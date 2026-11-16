import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '@core/services/auth.service';
import { AuthLayoutComponent, ButtonComponent } from '@shared/index';

@Component({
  selector: 'app-admin-login',
  imports: [ReactiveFormsModule, ButtonComponent, AuthLayoutComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private googleMfa = false;
  private readonly destroyRef = inject(DestroyRef);

  protected readonly submitting = signal(false);
  protected readonly googleStarting = signal(false);
  protected readonly needsCode = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    code: [''],
  });

  constructor() {
    const params = this.route.snapshot.queryParamMap;
    if (params.get('google') === 'mfa') {
      this.googleMfa = true;
      this.needsCode.set(true);
      this.form.controls.email.clearValidators();
      this.form.controls.password.clearValidators();
      this.form.controls.email.updateValueAndValidity();
      this.form.controls.password.updateValueAndValidity();
      this.requireCode();
    } else if (params.has('google_error')) {
      this.error.set('Google sign-in could not be completed. Use an approved admin account or try email and password.');
    }
    if (params.has('google') || params.has('google_error')) {
      void this.router.navigate([], { queryParams: { google: null, google_error: null }, queryParamsHandling: 'merge', replaceUrl: true });
    }
  }

  protected startGoogle(): void {
    if (this.submitting()) return;
    this.submitting.set(true);
    this.error.set('');
    this.googleStarting.set(true);
    this.auth.startGoogle().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (target) => window.location.assign(target),
      error: (err: Error) => { this.submitting.set(false); this.googleStarting.set(false); this.error.set(err.message); },
    });
  }

  private requireCode(): void {
    this.form.controls.code.setValidators([Validators.required, Validators.pattern(/^\d{6}$/)]);
    this.form.controls.code.updateValueAndValidity();
  }

  protected back(): void {
    this.googleMfa = false;
    this.form.controls.password.reset('');
    this.form.controls.email.setValidators([Validators.required, Validators.email]);
    this.form.controls.password.setValidators(Validators.required);
    this.form.controls.email.updateValueAndValidity();
    this.form.controls.password.updateValueAndValidity();
    this.needsCode.set(false);
    this.error.set('');
    this.form.controls.code.reset('');
    this.form.controls.code.clearValidators();
    this.form.controls.code.updateValueAndValidity();
  }

  protected submit(): void {
    if (this.form.invalid || this.submitting()) return;
    this.submitting.set(true);
    this.error.set('');
    const { email, password, code } = this.form.getRawValue();
    const request = this.googleMfa ? this.auth.verifyGoogle(code) : this.auth.login(email, password, this.needsCode() ? code : undefined);
    request
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          if (res.mfaRequired) {
            this.needsCode.set(true);
            this.requireCode();
          } else {
            void this.router.navigate(['/']);
          }
        },
        error: (err: Error) => {
          this.submitting.set(false);
          this.error.set(err.message);
        },
      });
  }
}
