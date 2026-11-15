import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminUser, AdminUserDetail } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { pagedList } from '@core/paged-list';
import {
  BadgeComponent,
  ButtonComponent,
  DrawerComponent,
  EmptyStateComponent,
  ErrorBannerComponent,
  PageHeaderComponent,
  PagerComponent,
  ReasonDialogComponent,
  SkeletonLoaderComponent,
  TableToolbarComponent,
  ToastService,
} from '@shared/index';

type Action = { kind: 'suspend' | 'reactivate'; user: AdminUser };

@Component({
  selector: 'app-admin-users',
  imports: [
    FormsModule, DatePipe, RouterLink, PageHeaderComponent, ErrorBannerComponent, TableToolbarComponent, BadgeComponent,
    ButtonComponent, DrawerComponent, EmptyStateComponent, PagerComponent, SkeletonLoaderComponent, ReasonDialogComponent,
  ],
  template: `
    <app-page-header title="Users" />
    @if (list.error()) { <app-error-banner [message]="list.error()" (retried)="list.load()" /> }

    <section class="panel">
      <app-table-toolbar placeholder="Search name or email" [searchQuery]="query()" (searchQueryChange)="query.set($event)" (searchSubmitted)="list.search()" [count]="list.range()">
        <div filters class="row">
          <select class="sel" aria-label="Status" [ngModel]="status()" (ngModelChange)="status.set($event); list.search()">
            <option value="all">All</option><option value="active">Active</option><option value="suspended">Suspended</option><option value="inactive">Inactive</option>
          </select>
        </div>
      </app-table-toolbar>

      @if (list.loading()) {
        <app-skeleton-loader variant="table-row" [count]="6" />
      } @else {
        <div class="scroll">
          <table>
            <thead><tr><th>User</th><th>Status</th><th class="num">Workspaces</th><th>Joined</th><th></th></tr></thead>
            <tbody>
              @for (u of list.items(); track u.id) {
                <tr class="clickable" (click)="open(u.id)">
                  <td><div class="strong">{{ u.display_name }}</div><div class="mono">{{ u.email }}</div></td>
                  <td><app-badge [variant]="u.suspended_at ? 'danger' : u.is_active ? 'success' : 'neutral'" [dot]="true">{{ u.suspended_at ? 'Suspended' : u.is_active ? 'Active' : 'Inactive' }}</app-badge></td>
                  <td class="num">{{ u.workspace_count }}</td>
                  <td>{{ u.created_at | date: 'mediumDate' }}</td>
                  <td class="num" (click)="$event.stopPropagation()">
                    <app-button variant="ghost" size="sm" (clicked)="action.set({ kind: u.suspended_at ? 'reactivate' : 'suspend', user: u })">{{ u.suspended_at ? 'Reactivate' : 'Suspend' }}</app-button>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5"><app-empty-state message="No users." /></td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [hasPrev]="list.hasPrev()" [hasNext]="list.hasNext()" (prevClicked)="list.move(-1)" (nextClicked)="list.move(1)" />
      }
    </section>

    <app-drawer [isOpen]="detail() !== null || detailError() !== ''" [title]="detail()?.display_name || 'User'" [subtitle]="detail()?.email" (closed)="close()">
      @if (detailError()) {
        <app-error-banner [message]="detailError()" [retryable]="false" />
      } @else if (detail(); as d) {
        <div class="stack">
          @if (d.suspended_at) {
            <div class="panel panel-body">Suspended {{ d.suspended_at | date: 'medium' }} — {{ d.suspended_reason }}</div>
          }
          <section class="panel">
            <dl class="kv">
              <dt>Position</dt><dd>{{ d.position_title || '—' }}</dd>
              <dt>Locale</dt><dd class="mono">{{ d.locale }} · {{ d.timezone }}</dd>
              <dt>Created</dt><dd>{{ d.created_at | date: 'medium' }}</dd>
              <dt>Last activity</dt><dd>{{ d.last_activity_at ? (d.last_activity_at | date: 'medium') : '—' }}</dd>
            </dl>
          </section>
          <section class="panel">
            <h2 class="panel-title">Workspaces ({{ d.memberships.length }})</h2>
            <table><tbody>
              @for (m of d.memberships; track m.workspace_id) {
                <tr><td><a [routerLink]="['/workspaces', m.workspace_id]">{{ m.workspace_name }}</a></td><td>{{ m.role }}</td><td class="mono">{{ m.joined_at | date: 'mediumDate' }}</td></tr>
              }
            </tbody></table>
          </section>
        </div>
      }
    </app-drawer>

    <app-reason-dialog
      [isOpen]="action() !== null"
      [title]="(action()?.kind === 'suspend' ? 'Suspend ' : 'Reactivate ') + (action()?.user?.display_name ?? '')"
      [confirmText]="action()?.kind === 'suspend' ? 'Suspend' : 'Reactivate'"
      [danger]="action()?.kind === 'suspend'"
      [loading]="busy()"
      (confirmed)="run($event)"
      (cancelled)="action.set(null)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsersComponent {
  private readonly api = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly query = signal('');
  protected readonly status = signal('all');
  protected readonly list = pagedList<AdminUser>((limit, offset) => this.api.users(this.query(), limit, offset, this.status()));

  protected readonly detail = signal<AdminUserDetail | null>(null);
  protected readonly detailError = signal('');
  protected readonly action = signal<Action | null>(null);
  protected readonly busy = signal(false);

  constructor() {
    this.list.load();
  }

  protected open(id: string): void {
    this.detailError.set('');
    this.api
      .userDetail(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (d) => this.detail.set(d), error: () => this.detailError.set('Failed to load user.') });
  }

  protected close(): void {
    this.detail.set(null);
    this.detailError.set('');
  }

  protected run(reason: string): void {
    const a = this.action();
    if (!a) return;
    this.busy.set(true);
    const call = a.kind === 'suspend' ? this.api.suspendUser(a.user.id, reason) : this.api.unsuspendUser(a.user.id, reason);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.busy.set(false);
        this.action.set(null);
        this.toast.success(a.kind === 'suspend' ? 'User suspended.' : 'User reactivated.');
        this.list.load();
      },
      error: () => {
        this.busy.set(false);
        this.toast.error('Action failed.');
      },
    });
  }
}
