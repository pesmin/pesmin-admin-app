import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AdminSessionInfo } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { ButtonComponent, DrawerComponent, ToastService } from '@shared/index';

@Component({
  selector: 'app-security-drawer',
  imports: [FormsModule, DatePipe, ButtonComponent, DrawerComponent],
  template: `
    <app-drawer [isOpen]="isOpen()" title="Security" (closed)="closed.emit()">
      <div class="stack">
        <section class="panel">
          <h2 class="panel-title">Password</h2>
          <div class="panel-body stack">
            <div class="field"><label for="pw-cur">Current</label>
              <input id="pw-cur" type="password" class="input" autocomplete="current-password" [ngModel]="current()" (ngModelChange)="current.set($event)" /></div>
            <div class="field"><label for="pw-new">New (min 8)</label>
              <input id="pw-new" type="password" class="input" autocomplete="new-password" [ngModel]="next()" (ngModelChange)="next.set($event)" /></div>
            <div class="field"><label for="pw-conf">Confirm</label>
              <input id="pw-conf" type="password" class="input" autocomplete="new-password" [ngModel]="confirm()" (ngModelChange)="confirm.set($event)" /></div>
            <app-button variant="primary" size="sm" [loading]="saving()" [disabled]="!current() || next().length < 8 || next() !== confirm()" (clicked)="changePassword()">Update</app-button>
          </div>
        </section>
        <section class="panel">
          <h2 class="panel-title">Sessions</h2>
          <table>
            <tbody>
              @for (s of sessions(); track s.token_hash_prefix) {
                <tr>
                  <td><div>{{ s.ip || '—' }}</div><div class="mono">{{ s.last_used_at | date: 'short' }}</div></td>
                  <td class="num"><app-button variant="ghost" size="sm" (clicked)="revoke(s)">Revoke</app-button></td>
                </tr>
              }
            </tbody>
          </table>
        </section>
      </div>
    </app-drawer>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SecurityDrawerComponent {
  private readonly api = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly isOpen = input(false);
  readonly closed = output<void>();

  protected readonly current = signal('');
  protected readonly next = signal('');
  protected readonly confirm = signal('');
  protected readonly saving = signal(false);
  protected readonly sessions = signal<AdminSessionInfo[]>([]);

  constructor() {
    effect(() => {
      if (this.isOpen()) this.loadSessions();
    });
  }

  protected changePassword(): void {
    this.saving.set(true);
    this.api
      .changeOwnPassword(this.current(), this.next())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.current.set('');
          this.next.set('');
          this.confirm.set('');
          this.toast.success('Password updated.');
        },
        error: (e) => {
          this.saving.set(false);
          this.toast.error(e?.error?.error?.message || 'Could not update password.');
        },
      });
  }

  protected revoke(s: AdminSessionInfo): void {
    this.api
      .revokeSession(s.token_hash_prefix)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: () => this.loadSessions(), error: () => this.toast.error('Could not revoke session.') });
  }

  private loadSessions(): void {
    this.api.activeSessions().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((items) => this.sessions.set(items));
  }
}
