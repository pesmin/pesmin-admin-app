import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, tap, throwError } from 'rxjs';
import { environment } from '@env/environment';
import { AdminSessionUser, ApiEnvelope } from '@core/models/admin.models';

export type LoginResult = { mfaRequired: true } | { mfaRequired: false; user: AdminSessionUser };

/** The session lives in an HttpOnly cookie set by the API; nothing credential-like is kept in JS. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _user = signal<AdminSessionUser | null>(null);
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);

  login(email: string, password: string, code?: string): Observable<LoginResult> {
    return this.http
      .post<ApiEnvelope<{ admin?: AdminSessionUser; mfa_required?: boolean }>>(`${environment.apiUrl}/auth/login`, {
        email,
        password,
        code,
      })
      .pipe(
        map((res): LoginResult => {
          if (res.data?.mfa_required) return { mfaRequired: true };
          const user = res.data?.admin as AdminSessionUser;
          this._user.set(user);
          return { mfaRequired: false, user };
        }),
        catchError((err: unknown) => throwError(() => new Error(this.loginMessage(err)))),
      );
  }

  /** Re-establishes the session from the cookie; false when there is none. */
  restore(): Observable<boolean> {
    return this.fetchMe().pipe(
      map(() => true),
      catchError(() => {
        this.clear();
        return of(false);
      }),
    );
  }

  refresh(): Observable<AdminSessionUser> {
    return this.fetchMe();
  }

  logout(): Observable<void> {
    return this.http.post(`${environment.apiUrl}/auth/logout`, {}).pipe(
      catchError(() => of(null)),
      map(() => undefined),
      tap(() => this.clear()),
    );
  }

  clear(): void {
    this._user.set(null);
  }

  private fetchMe(): Observable<AdminSessionUser> {
    return this.http.get<ApiEnvelope<AdminSessionUser>>(`${environment.apiUrl}/me`).pipe(
      map((res) => {
        if (!res.data) throw new Error('empty session');
        return res.data;
      }),
      tap((user) => this._user.set(user)),
    );
  }

  private loginMessage(err: unknown): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 429) return 'Too many attempts. Try again in 15 minutes.';
      if (err.status === 401) return err.error?.error?.message?.includes('code') ? 'Invalid code.' : 'Invalid email or password.';
    }
    return 'Sign in failed.';
  }
}
