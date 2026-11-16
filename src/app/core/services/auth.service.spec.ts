import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  it('signs in an admin and exposes the session user', () => {
    let done = false;
    auth.login('a@b.co', 'pw').subscribe(() => (done = true));
    http
      .expectOne('/api/v1/admin/auth/login')
      .flush({ success: true, data: { admin: { id: '1', email: 'a@b.co', display_name: 'A' } } });
    expect(done).toBe(true);
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('asks for a code when the admin has two-factor on', () => {
    let result: unknown;
    auth.login('a@b.co', 'pw').subscribe((r) => (result = r));
    http.expectOne('/api/v1/admin/auth/login').flush({ data: { mfa_required: true } });
    expect(result).toEqual({ mfaRequired: true });
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('starts Google sign-in without storing a token', () => {
    let target = '';
    auth.startGoogle().subscribe((url) => (target = url));
    http.expectOne('/api/v1/admin/auth/google').flush({ data: { url: 'https://accounts.google.com/o/oauth2/v2/auth?state=test' } });
    expect(target).toContain('https://accounts.google.com/');
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('rejects an invalid login envelope instead of accepting an empty session', () => {
    let message = '';
    auth.login('a@b.co', 'pw').subscribe({ error: (e: Error) => (message = e.message) });
    http.expectOne('/api/v1/admin/auth/login').flush({});
    expect(message).toContain('Sign in failed');
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('verifies Google MFA through the separate endpoint', () => {
    auth.verifyGoogle('123456').subscribe();
    const req = http.expectOne('/api/v1/admin/auth/google/mfa');
    expect(req.request.body).toEqual({ code: '123456' });
    req.flush({ data: { admin: { id: '1', email: 'a@b.co', display_name: 'A' } } });
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('rejects wrong credentials and keeps the session empty', () => {
    let message = '';
    auth.login('a@b.co', 'pw').subscribe({ error: (e: Error) => (message = e.message) });
    http.expectOne('/api/v1/admin/auth/login').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(message).toContain('Invalid email or password');
    expect(auth.isAuthenticated()).toBe(false);
  });
});
