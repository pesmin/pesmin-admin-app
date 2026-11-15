import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '@core/services/auth.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // An expired session on a protected call sends the admin back to sign-in.
      const isAuthCall = ['/admin/auth/login', '/admin/me/mfa/', '/admin/me/password'].some((u) => req.url.includes(u)) || req.url.endsWith('/admin/me');
      if (error.status === 401 && !isAuthCall && auth.isAuthenticated()) {
        auth.clear();
        void router.navigate(['/login']);
      }
      return throwError(() => error);
    }),
  );
};
