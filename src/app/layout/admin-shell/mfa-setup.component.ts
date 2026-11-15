import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import QRCode from 'qrcode';
import { AdminApiService } from '@core/services/admin-api.service';
import { AuthLayoutComponent, ButtonComponent } from '@shared/index';

const APP_STORE = 'https://apps.apple.com/app/google-authenticator/id388497605';
const PLAY_STORE = 'https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2';

/** Blocks the console until the admin has linked an authenticator app (Google Authenticator or any TOTP app). */
@Component({
  selector: 'app-mfa-setup',
  imports: [FormsModule, ButtonComponent, AuthLayoutComponent],
  template: `
    <app-auth-layout title="Secure your account">
      @if (unavailable()) {
        <p class="err">Two-factor is not configured on the server.</p>
        <app-button variant="secondary" size="lg" [fullWidth]="true" (clicked)="skipped.emit()">Continue without</app-button>
      } @else {
        <ol class="steps">
          <li>
            <span class="n">1</span>
            <div>
              <strong>Install Google Authenticator</strong>
              <p>On your phone, from <a [href]="appStore" target="_blank" rel="noopener noreferrer">App Store</a> or <a [href]="playStore" target="_blank" rel="noopener noreferrer">Google Play</a>. Any authenticator app works.</p>
            </div>
          </li>
          <li>
            <span class="n">2</span>
            <div>
              <strong>Scan this QR code</strong>
              <p>Open the app, tap <em>+</em>, then <em>Scan a QR code</em>.</p>
              <div class="qr">
                @if (qr()) { <img [src]="qr()" width="176" height="176" alt="QR code to add the Pesmin Admin account to an authenticator app" /> }
                @else { <span class="qr-wait">Preparing…</span> }
              </div>
              <button type="button" class="link" (click)="manual.set(!manual())">{{ manual() ? 'Hide the key' : "Can't scan? Enter a key instead" }}</button>
              @if (manual()) {
                <div class="keyrow">
                  <code class="key">{{ secret() }}</code>
                  <button type="button" class="link" (click)="copy()">{{ copied() ? 'Copied' : 'Copy' }}</button>
                </div>
              }
            </div>
          </li>
          <li>
            <span class="n">3</span>
            <div class="grow">
              <strong>Enter the 6-digit code</strong>
              <input id="mfa-code" class="input big" inputmode="numeric" maxlength="6" autocomplete="one-time-code" aria-label="6-digit code" [ngModel]="code()" (ngModelChange)="code.set($event)" (keyup.enter)="enable()" />
            </div>
          </li>
        </ol>
        @if (error()) { <p class="err" role="alert">{{ error() }}</p> }
        <app-button variant="primary" size="lg" [fullWidth]="true" [loading]="busy()" [disabled]="code().length < 6 || !secret()" (clicked)="enable()">Turn on two-factor</app-button>
      }
    </app-auth-layout>
  `,
  styles: `
    .steps { list-style: none; margin: 0 0 4px; padding: 0; display: flex; flex-direction: column; gap: 18px; }
    .steps li { display: flex; gap: 12px; }
    .grow { flex: 1; display: flex; flex-direction: column; gap: 8px; }
    .n { flex: none; display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; font-size: 12px; font-weight: 600; color: var(--color-teal-600); background: var(--color-teal-50); }
    strong { font-size: 13.5px; }
    p { margin: 2px 0 0; color: var(--color-text-secondary); font-size: 12.5px; line-height: 1.5; }
    a, .link { color: var(--color-teal-600); font-size: 12.5px; }
    a:hover, .link:hover { text-decoration: underline; }
    .qr { display: grid; place-items: center; width: 200px; height: 200px; margin: 10px 0 8px; background: #fff; border: 1px solid var(--color-border-subtle); border-radius: 8px; }
    .qr-wait { font-size: 12px; color: var(--color-text-muted); }
    .keyrow { display: flex; align-items: center; gap: 10px; margin-top: 8px; }
    .key { font-family: var(--font-mono); font-size: 12px; padding: 6px 8px; background: var(--color-canvas); border: 1px solid var(--color-border-subtle); border-radius: 6px; word-break: break-all; user-select: all; }
    .big { height: 42px; font-size: 18px; letter-spacing: 0.4em; text-align: center; font-family: var(--font-mono); }
    .err { color: var(--color-brand-danger); font-size: 12.5px; margin: 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MfaSetupComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly done = output<void>();
  readonly skipped = output<void>();
  protected readonly appStore = APP_STORE;
  protected readonly playStore = PLAY_STORE;
  protected readonly secret = signal('');
  protected readonly qr = signal('');
  protected readonly manual = signal(false);
  protected readonly copied = signal(false);
  protected readonly code = signal('');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly unavailable = signal(false);

  ngOnInit(): void {
    this.api
      .mfaSetup()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: async (r) => {
          this.secret.set(r.secret);
          this.qr.set(await QRCode.toDataURL(r.uri, { width: 176, margin: 1, color: { dark: '#14242B', light: '#FFFFFF' } }));
        },
        error: (e) => (e.status === 503 ? this.unavailable.set(true) : this.error.set('Could not start setup. Reload the page.')),
      });
  }

  protected copy(): void {
    void navigator.clipboard?.writeText(this.secret());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1500);
  }

  protected enable(): void {
    if (this.code().length < 6 || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.api
      .mfaEnable(this.code())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.done.emit(),
        error: () => {
          this.busy.set(false);
          this.error.set('That code did not work. Check the app and try again.');
        },
      });
  }
}
