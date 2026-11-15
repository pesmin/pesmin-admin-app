import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '@core/services/auth.service';
import { AuthLayoutComponent, ButtonComponent } from '@shared/index';

@Component({
  selector: 'app-admin-login',
  imports: [ReactiveFormsModule, ButtonComponent, AuthLayoutComponent],
  template: `
    <app-auth-layout [title]="needsCode() ? 'Enter your code' : 'Sign in'">
      <form class="form" [formGroup]="form" (ngSubmit)="submit()">
        @if (needsCode()) {
          <p class="hint">Open your authenticator app and enter the 6-digit code.</p>
          <div class="field">
            <label for="code">Authenticator code</label>
            <input id="code" class="input big" formControlName="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" autofocus />
          </div>
        } @else {
          <div class="field">
            <label for="email">Email</label>
            <input id="email" class="input big" type="email" formControlName="email" autocomplete="username" placeholder="name@pesmin.com" autofocus />
          </div>
          <div class="field">
            <label for="password">Password</label>
            <input id="password" class="input big" type="password" formControlName="password" autocomplete="current-password" />
          </div>
        }
        @if (error()) {
          <p class="error" role="alert">{{ error() }}</p>
        }
        <app-button variant="primary" size="lg" type="submit" [fullWidth]="true" [loading]="submitting()" [disabled]="form.invalid">
          {{ needsCode() ? 'Verify' : 'Sign in' }}
        </app-button>
        @if (needsCode()) {
          <button type="button" class="link" (click)="back()">Use a different account</button>
        }
      </form>
    </app-auth-layout>
  `,
  styles: `
    .form { display: flex; flex-direction: column; gap: 16px; }
    .hint { margin: 0; color: var(--color-text-secondary); }
    .big { height: 42px; font-size: 14px; }
    .error { margin: 0; padding: 9px 12px; font-size: 12.5px; color: var(--color-brand-danger); background: #FEF3F2; border: 1px solid #FECDCA; border-radius: 6px; }
    .link { align-self: center; font-size: 12.5px; color: var(--color-teal-600); }
    .link:hover { text-decoration: underline; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly submitting = signal(false);
  protected readonly needsCode = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
    code: [''],
  });

  protected back(): void {
    this.needsCode.set(false);
    this.error.set('');
    this.form.controls.code.reset('');
    this.form.controls.code.clearValidators();
  }

  protected submit(): void {
    if (this.form.invalid || this.submitting()) return;
    this.submitting.set(true);
    this.error.set('');
    const { email, password, code } = this.form.getRawValue();
    this.auth
      .login(email, password, this.needsCode() ? code : undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          if (res.mfaRequired) {
            this.needsCode.set(true);
            this.form.controls.code.setValidators([Validators.required, Validators.minLength(6)]);
            this.form.controls.code.updateValueAndValidity();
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
