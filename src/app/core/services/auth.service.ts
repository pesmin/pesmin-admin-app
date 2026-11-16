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
          const user = res.data?.admin;
          if (!user?.id || !user.email) throw new Error("Sign in failed. Check the portal API configuration.");
          this._user.set(user);
          return { mfaRequired: false, user };
        }),
        catchError((err: unknown) => throwError(() => new Error(this.loginMessage(err)))),
      );
  }

  startGoogle(): Observable<string> {
    return this.http.post<ApiEnvelope<{ url: string }>>(`${environment.apiUrl}/auth/google`, {}).pipe(
      map((res) => {
        if (!res.data?.url) throw new Error('Google sign-in is unavailable. Use email and password.');
        const target = new URL(res.data.url);
        if (target.origin !== 'https://accounts.google.com') throw new Error('Invalid Google sign-in URL.');
        return target.href;
      }),
      catchError((err: unknown) => throwError(() => new Error(
        err instanceof HttpErrorResponse && err.status === 503
          ? 'Google sign-in is not configured yet. Use email and password.'
          : 'Could not connect to Google sign-in. Try again or use email and password.',
      ))),
    );
  }

  verifyGoogle(code: string): Observable<LoginResult> {
    return this.http.post<ApiEnvelope<{ admin: AdminSessionUser }>>(`${environment.apiUrl}/auth/google/mfa`, { code }).pipe(
      map((res): LoginResult => {
        const user = res.data?.admin;
        if (!user?.id || !user.email) throw new Error('Sign in failed.');
        this._user.set(user);
        return { mfaRequired: false, user };
      }),
      catchError((err: unknown) => throwError(() => new Error(
        err instanceof HttpErrorResponse && err.status === 401
          ? this.googleMfaMessage(err)
          : this.loginMessage(err),
      ))),
    );
  }

  private googleMfaMessage(err: HttpErrorResponse): string {
    const body: unknown = err.error;
    if (body && typeof body === 'object' && 'error' in body) {
      const detail = body.error;
      if (detail && typeof detail === 'object' && 'message' in detail && typeof detail.message === 'string' && detail.message.includes('expired')) {
        return 'Google verification expired. Choose “Use a different account” and sign in with Google again.';
      }
    }
    return 'Invalid code.';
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
      if ([0, 404, 405, 502, 503, 504].includes(err.status) || err.status === 200) return 'Cannot reach the sign-in service. Please try again later.';
      if (err.status === 429) return 'Too many attempts. Try again in 15 minutes.';
      if (err.status === 401) return err.error?.error?.message?.includes('code') ? 'Invalid code.' : 'Invalid email or password.';
    }
    return 'Sign in failed.';
  }
}
