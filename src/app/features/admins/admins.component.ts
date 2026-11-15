import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { PlatformAdmin } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { AuthService } from '@core/services/auth.service';
import { BadgeComponent, ButtonComponent, DrawerComponent, ErrorBannerComponent, PageHeaderComponent, ReasonDialogComponent, SkeletonLoaderComponent, ToastService } from '@shared/index';

const ROLES = [
  { value: 'owner', label: 'Owner — everything' },
  { value: 'support', label: 'Support — users, tickets, announcements' },
  { value: 'billing', label: 'Billing — subscriptions, orders' },
  { value: 'readonly', label: 'Read only' },
];

type Mode = 'create' | 'edit' | 'password';

@Component({
  selector: 'app-admin-admins',
  imports: [FormsModule, DatePipe, PageHeaderComponent, ErrorBannerComponent, BadgeComponent, ButtonComponent, DrawerComponent, SkeletonLoaderComponent, ReasonDialogComponent],
  template: `
    <app-page-header title="Staff">
      @if (isOwner()) { <app-button actions variant="primary" size="sm" (clicked)="openCreate()">New admin</app-button> }
    </app-page-header>
    @if (error()) { <app-error-banner [message]="error()" (retried)="load()" /> }

    <section class="panel">
      @if (loading()) {
        <app-skeleton-loader variant="table-row" [count]="4" />
      } @else {
        <table>
          <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Created</th><th></th></tr></thead>
          <tbody>
            @for (a of admins(); track a.id) {
              <tr>
                <td><div class="strong">{{ a.display_name }}</div><div class="mono">{{ a.email }}</div></td>
                <td>{{ a.role }}</td>
                <td><app-badge [variant]="a.is_active ? 'success' : 'danger'">{{ a.is_active ? 'Active' : 'Disabled' }}</app-badge></td>
                <td>{{ a.created_at | date: 'mediumDate' }}</td>
                <td class="num">@if (isOwner()) { <app-button variant="secondary" size="sm" (clicked)="openEdit(a)">Edit</app-button> }</td>
              </tr>
            }
          </tbody>
        </table>
      }
    </section>

    <app-drawer [isOpen]="mode() !== null" [title]="title()" (closed)="mode.set(null)">
      <div class="stack">
        @if (mode() === 'create') {
          <div class="field"><label for="a-email">Email</label><input id="a-email" type="email" class="input" [ngModel]="email()" (ngModelChange)="email.set($event)" /></div>
        }
        @if (mode() !== 'password') {
          <div class="field"><label for="a-name">Name</label><input id="a-name" class="input" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
          <div class="field"><label for="a-role">Role</label>
            <select id="a-role" class="sel" [ngModel]="role()" (ngModelChange)="role.set($event)">
              @for (r of roles; track r.value) { <option [value]="r.value">{{ r.label }}</option> }
            </select></div>
        }
        @if (mode() === 'edit') {
          <label class="row"><input type="checkbox" [checked]="active()" (change)="active.set($any($event.target).checked)" /> Active</label>
        }
        @if (mode() !== 'edit') {
          <div class="field"><label for="a-pw">{{ mode() === 'create' ? 'Temporary password' : 'New password' }} (min 8)</label>
            <input id="a-pw" type="password" class="input" autocomplete="new-password" [ngModel]="password()" (ngModelChange)="password.set($event)" /></div>
        }
        @if (mode() !== 'create') {
          <div class="field"><label for="a-why">Reason</label>
            <textarea id="a-why" class="textarea" rows="2" maxlength="500" [ngModel]="reason()" (ngModelChange)="reason.set($event)"></textarea></div>
        }
        <div class="row">
          <app-button variant="secondary" (clicked)="mode.set(null)">Cancel</app-button>
          <app-button variant="primary" [loading]="busy()" [disabled]="!canSubmit()" (clicked)="submit()">Save</app-button>
        </div>
        @if (mode() === 'edit') {
          <div class="row">
            <app-button variant="secondary" size="sm" (clicked)="mode.set('password')">Reset password</app-button>
            <app-button variant="secondary" size="sm" (clicked)="mfaTarget.set(editing())">Reset two-factor</app-button>
          </div>
        }
      </div>
    </app-drawer>

    <app-reason-dialog [isOpen]="!!mfaTarget()" [title]="'Reset two-factor for ' + (mfaTarget()?.display_name ?? '')" confirmText="Reset" [danger]="true" [loading]="busy()" (confirmed)="resetMfa($event)" (cancelled)="mfaTarget.set(null)" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAdminsComponent {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly roles = ROLES;
  protected readonly admins = signal<PlatformAdmin[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly isOwner = computed(() => this.auth.user()?.role === 'owner');

  protected readonly mode = signal<Mode | null>(null);
  protected readonly editing = signal<PlatformAdmin | null>(null);
  protected readonly mfaTarget = signal<PlatformAdmin | null>(null);
  protected readonly email = signal('');
  protected readonly name = signal('');
  protected readonly role = signal('support');
  protected readonly active = signal(true);
  protected readonly password = signal('');
  protected readonly reason = signal('');

  protected readonly title = computed(() => (this.mode() === 'create' ? 'New admin' : this.mode() === 'password' ? 'Reset password' : (this.editing()?.display_name ?? '')));
  protected readonly canSubmit = computed(() => {
    const reasonOk = this.reason().trim().length >= 5;
    switch (this.mode()) {
      case 'create': return !!this.email() && !!this.name() && this.password().length >= 8;
      case 'password': return this.password().length >= 8 && reasonOk;
      default: return !!this.name() && reasonOk;
    }
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.platformAdmins().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (list) => { this.admins.set(list); this.loading.set(false); },
      error: () => { this.error.set('Failed to load.'); this.loading.set(false); },
    });
  }

  protected openCreate(): void {
    this.reset();
    this.mode.set('create');
  }

  protected openEdit(a: PlatformAdmin): void {
    this.reset();
    this.editing.set(a);
    this.name.set(a.display_name);
    this.role.set(a.role);
    this.active.set(a.is_active);
    this.mode.set('edit');
  }

  protected submit(): void {
    const target = this.editing();
    let call: Observable<unknown>;
    switch (this.mode()) {
      case 'create': call = this.api.createAdmin(this.email().trim(), this.name().trim(), this.role(), this.password()); break;
      case 'password': call = this.api.resetAdminPassword(target!.id, this.password(), this.reason().trim()); break;
      default: call = this.api.updateAdmin(target!.id, this.name().trim(), this.role(), this.active(), this.reason().trim());
    }
    this.run(call, 'Saved.', () => this.mode.set(null));
  }

  protected resetMfa(reason: string): void {
    const a = this.mfaTarget();
    if (!a) return;
    this.run(this.api.resetAdminMfa(a.id, reason), 'Two-factor reset.', () => { this.mfaTarget.set(null); this.mode.set(null); });
  }

  private run(call: Observable<unknown>, success: string, done: () => void): void {
    this.busy.set(true);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.busy.set(false); done(); this.toast.success(success); this.load(); },
      error: (e) => { this.busy.set(false); this.toast.error(e?.error?.error?.message || 'Action failed.'); },
    });
  }

  private reset(): void {
    this.editing.set(null);
    this.email.set(''); this.name.set(''); this.role.set('support'); this.active.set(true); this.password.set(''); this.reason.set('');
  }
}
