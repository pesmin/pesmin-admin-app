import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '@core/services/auth.service';
import { AdminLoginComponent } from './login.component';

describe('AdminLoginComponent', () => {
  const auth = {
    login: vi.fn(),
    verifyGoogle: vi.fn(),
    startGoogle: vi.fn(),
  };
  const router = { navigate: vi.fn().mockResolvedValue(true) };

  function render(params: Record<string, string> = {}) {
    TestBed.configureTestingModule({
      imports: [AdminLoginComponent],
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(params) } } },
      ],
    });
    const fixture = TestBed.createComponent(AdminLoginComponent);
    fixture.detectChanges();
    return fixture;
  }

  beforeEach(() => { vi.clearAllMocks(); });

  it('verifies Google MFA without requiring hidden email/password fields', () => {
    auth.verifyGoogle.mockReturnValue(of({ mfaRequired: false, user: { id: '1' } }));
    const fixture = render({ google: 'mfa' });
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('#email')).toBeNull();
    const code = element.querySelector<HTMLInputElement>('#code')!;
    code.value = '123456';
    code.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const verify = element.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(verify.disabled).toBe(false);
    verify.click();
    expect(auth.verifyGoogle).toHaveBeenCalledWith('123456');
    expect(auth.login).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('restores required credentials when choosing another account', () => {
    const fixture = render({ google: 'mfa' });
    const element: HTMLElement = fixture.nativeElement;
    element.querySelector<HTMLButtonElement>('button.link')!.click();
    fixture.detectChanges();
    expect(element.querySelector('#code')).toBeNull();
    expect(element.querySelector('#email')).not.toBeNull();
    expect(element.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(true);
    expect(element.textContent).toContain('Continue with Google');
  });

  it('shows a recoverable Google initiation error', () => {
    auth.startGoogle.mockReturnValue(throwError(() => new Error('Google is not configured.')));
    const fixture = render();
    const element: HTMLElement = fixture.nativeElement;
    element.querySelector<HTMLButtonElement>('button')!.click();
    fixture.detectChanges();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('Google is not configured.');
    expect(element.querySelector<HTMLButtonElement>('button')!.disabled).toBe(false);
  });

  it('explains callback failure and clears the callback marker from the URL', () => {
    const fixture = render({ google_error: 'failed' });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Use an approved admin account');
    expect(router.navigate).toHaveBeenCalledWith([], expect.objectContaining({ replaceUrl: true }));
  });
});
