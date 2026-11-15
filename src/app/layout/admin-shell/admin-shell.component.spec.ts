import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminShellComponent } from './admin-shell.component';
import { AuthService } from '@core/services/auth.service';
import { AdminApiService } from '@core/services/admin-api.service';
import { IdleTimeoutService } from '@core/services/idle-timeout.service';

function setup(mfaEnabled: boolean) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: { user: signal({ id: '1', email: 'a@b.co', display_name: 'Ann', role: 'owner', mfa_enabled: mfaEnabled }) } },
      { provide: AdminApiService, useValue: { activeSessions: vi.fn(), mfaSetup: vi.fn().mockReturnValue(of({ secret: 'ABCDEF', uri: 'otpauth://totp/Pesmin:a@b.co?secret=ABCDEF' })) } },
      { provide: IdleTimeoutService, useValue: { start: vi.fn(), stop: vi.fn() } },
    ],
  });
  const f = TestBed.createComponent(AdminShellComponent);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

describe('AdminShellComponent', () => {
  it('shows the console navigation once two-factor is on', () => {
    const el = setup(true);
    expect(el.querySelector('nav')).not.toBeNull();
    expect(el.textContent).not.toContain('Marketing');
  });

  it('blocks the console until two-factor is set up', () => {
    const el = setup(false);
    expect(el.querySelector('nav')).toBeNull();
    expect(el.textContent).toContain('Secure your account');
    expect(el.textContent).toContain('Google Authenticator');
  });
});
