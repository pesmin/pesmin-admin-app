import { HttpInterceptorFn } from '@angular/common/http';

/** Marks API calls as coming from this app; the API rejects cookie-authenticated writes without it (CSRF). */
export const authInterceptor: HttpInterceptorFn = (req, next) =>
  next(req.clone({ setHeaders: { 'X-Pesmin-Admin': '1' } }));
