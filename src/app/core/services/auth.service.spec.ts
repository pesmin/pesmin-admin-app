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

  it('rejects wrong credentials and keeps the session empty', () => {
    let message = '';
    auth.login('a@b.co', 'pw').subscribe({ error: (e: Error) => (message = e.message) });
    http.expectOne('/api/v1/admin/auth/login').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(message).toContain('Invalid email or password');
    expect(auth.isAuthenticated()).toBe(false);
  });
});
