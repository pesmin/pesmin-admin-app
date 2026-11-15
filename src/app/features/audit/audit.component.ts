import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AdminAuditLog } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { pagedList } from '@core/paged-list';
import {
  ButtonComponent, EmptyStateComponent, ErrorBannerComponent, PageHeaderComponent, PagerComponent,
  SkeletonLoaderComponent, TableToolbarComponent, ToastService,
} from '@shared/index';

const ACTIONS = [
  'admin.login', 'admin.create', 'admin.update', 'admin.reset_password', 'admin.mfa_reset', 'admin.mfa_enable', 'admin.change_password',
  'user.view', 'user.suspend', 'user.unsuspend', 'workspace.view', 'workspace.update_subscription',
  'feedback.view', 'feedback.status_update', 'feedback.assign', 'feedback.add_note', 'feedback.reply', 'feedback.priority',
  'billing.order_paid', 'billing.order_cancelled', 'billing.credits_granted',
  'announcement.create', 'announcement.update', 'announcement.delete',
];
const TARGETS = ['user', 'workspace', 'feedback', 'billing_order', 'platform_admin', 'announcement'];

@Component({
  selector: 'app-admin-audit',
  imports: [FormsModule, DatePipe, PageHeaderComponent, ErrorBannerComponent, TableToolbarComponent, ButtonComponent, EmptyStateComponent, PagerComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header title="Audit log">
      <app-button actions variant="secondary" size="sm" [loading]="exporting()" (clicked)="exportCsv()">Export CSV</app-button>
    </app-page-header>
    @if (list.error()) { <app-error-banner [message]="list.error()" (retried)="list.load()" /> }

    <section class="panel">
      <app-table-toolbar placeholder="Admin email or name" [searchQuery]="actor()" (searchQueryChange)="actor.set($event)" (searchSubmitted)="list.search()" [count]="list.range()">
        <div filters class="row">
          <select class="sel" aria-label="Action" [ngModel]="action()" (ngModelChange)="action.set($event); list.search()">
            <option value="all">All actions</option>
            @for (a of actions; track a) { <option [value]="a">{{ a }}</option> }
          </select>
          <select class="sel" aria-label="Target" [ngModel]="target()" (ngModelChange)="target.set($event); list.search()">
            <option value="all">All targets</option>
            @for (t of targets; track t) { <option [value]="t">{{ t }}</option> }
          </select>
          <input type="date" class="sel" aria-label="From" [ngModel]="from()" (ngModelChange)="from.set($event); list.search()" />
          <input type="date" class="sel" aria-label="To" [ngModel]="to()" (ngModelChange)="to.set($event); list.search()" />
        </div>
      </app-table-toolbar>
      @if (list.loading()) {
        <app-skeleton-loader variant="table-row" [count]="6" />
      } @else {
        <div class="scroll">
          <table>
            <thead><tr><th>Time</th><th>Admin</th><th>Action</th><th>Target</th><th>IP</th><th>Details</th></tr></thead>
            <tbody>
              @for (l of list.items(); track l.id) {
                <tr>
                  <td>{{ l.created_at | date: 'medium' }}</td>
                  <td><div class="strong">{{ l.admin_name }}</div><div class="mono">{{ l.admin_email }}</div></td>
                  <td class="mono">{{ l.action }}</td>
                  <td class="mono">{{ l.target_type }}:{{ l.target_id.slice(0, 8) }}</td>
                  <td class="mono">{{ l.ip || '—' }}</td>
                  <td class="mono">{{ summary(l.changes) }}</td>
                </tr>
              } @empty {
                <tr><td colspan="6"><app-empty-state message="No entries." /></td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [hasPrev]="list.hasPrev()" [hasNext]="list.hasNext()" (prevClicked)="list.move(-1)" (nextClicked)="list.move(1)" />
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAuditComponent {
  private readonly api = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly actions = ACTIONS;
  protected readonly targets = TARGETS;
  protected readonly actor = signal('');
  protected readonly action = signal('all');
  protected readonly target = signal('all');
  protected readonly from = signal('');
  protected readonly to = signal('');
  protected readonly exporting = signal(false);
  protected readonly list = pagedList<AdminAuditLog>((limit, offset) =>
    this.api.auditLogs(this.actor(), this.action(), this.target(), limit, offset, this.from() || undefined, this.to() || undefined),
  );

  constructor() {
    this.list.load();
  }

  protected summary(changes: Record<string, unknown> | null): string {
    return changes && Object.keys(changes).length ? JSON.stringify(changes) : '';
  }

  protected exportCsv(): void {
    this.exporting.set(true);
    this.api
      .downloadAuditCsv(this.actor(), this.action(), this.target(), this.from() || undefined, this.to() || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `audit-${new Date().toISOString().slice(0, 10)}.csv`;
          a.click();
          URL.revokeObjectURL(url);
          this.exporting.set(false);
        },
        error: () => {
          this.exporting.set(false);
          this.toast.error('Export failed.');
        },
      });
  }
}
