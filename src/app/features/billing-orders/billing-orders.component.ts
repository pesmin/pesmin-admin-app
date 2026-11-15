import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { AdminBillingOrder } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { AuthService } from '@core/services/auth.service';
import { pagedList } from '@core/paged-list';
import {
  BadgeComponent, BadgeVariant, ButtonComponent, EmptyStateComponent, ErrorBannerComponent, PageHeaderComponent,
  PagerComponent, ReasonDialogComponent, SkeletonLoaderComponent, TableToolbarComponent, ToastService,
} from '@shared/index';

type Pending = { kind: 'paid' | 'cancel'; order: AdminBillingOrder };

@Component({
  selector: 'app-admin-billing-orders',
  imports: [FormsModule, DatePipe, PageHeaderComponent, TableToolbarComponent, ErrorBannerComponent, BadgeComponent, ButtonComponent, PagerComponent, EmptyStateComponent, SkeletonLoaderComponent, ReasonDialogComponent],
  template: `
    <app-page-header title="Orders" />
    @if (list.error()) { <app-error-banner [message]="list.error()" (retried)="list.load()" /> }

    <section class="panel">
      <app-table-toolbar [showSearch]="false" [count]="list.range()">
        <div filters>
          <select class="sel" aria-label="Status" [ngModel]="status()" (ngModelChange)="status.set($event); list.search()">
            <option value="pending">Pending</option><option value="paid">Paid</option><option value="cancelled">Cancelled</option><option value="all">All</option>
          </select>
        </div>
      </app-table-toolbar>
      @if (list.loading()) {
        <app-skeleton-loader variant="table-row" [count]="5" />
      } @else {
        <div class="scroll">
          <table>
            <thead><tr><th>Reference</th><th>Workspace</th><th>Item</th><th class="num">Amount</th><th>Status</th><th>Date</th><th></th></tr></thead>
            <tbody>
              @for (o of list.items(); track o.id) {
                <tr>
                  <td class="mono strong">{{ o.reference }}</td>
                  <td>{{ o.workspace_name }}</td>
                  <td>{{ item(o) }}</td>
                  <td class="num strong">{{ money(o) }}</td>
                  <td><app-badge [variant]="badge(o.status)">{{ o.status }}</app-badge>@if (o.note) { <div class="mono">{{ o.note }}</div> }</td>
                  <td class="mono">{{ (o.paid_at || o.created_at) | date: 'medium' }}</td>
                  <td class="num">
                    @if (o.status === 'pending' && canManage()) {
                      <app-button variant="primary" size="sm" (clicked)="pending.set({ kind: 'paid', order: o })">Mark paid</app-button>
                      <app-button variant="ghost" size="sm" (clicked)="pending.set({ kind: 'cancel', order: o })">Cancel</app-button>
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="7"><app-empty-state message="No orders." /></td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [hasPrev]="list.hasPrev()" [hasNext]="list.hasNext()" (prevClicked)="list.move(-1)" (nextClicked)="list.move(1)" />
      }
    </section>

    <app-reason-dialog
      [isOpen]="!!pending()"
      [title]="(pending()?.kind === 'paid' ? 'Mark paid ' : 'Cancel ') + (pending()?.order?.reference ?? '')"
      [label]="pending()?.kind === 'paid' ? 'Payment note (bank, transaction ID)' : 'Reason'"
      [confirmText]="pending()?.kind === 'paid' ? 'Mark paid' : 'Cancel order'"
      [danger]="pending()?.kind === 'cancel'"
      [loading]="busy()"
      (confirmed)="run($event)"
      (cancelled)="pending.set(null)"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminBillingOrdersComponent {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly status = signal('pending');
  protected readonly list = pagedList<AdminBillingOrder>((limit, offset) => this.api.billingOrders(this.status(), limit, offset));
  protected readonly pending = signal<Pending | null>(null);
  protected readonly busy = signal(false);
  protected readonly canManage = computed(() => ['owner', 'billing'].includes(this.auth.user()?.role ?? ''));

  constructor() {
    this.list.load();
  }

  protected run(text: string): void {
    const p = this.pending();
    if (!p) return;
    this.busy.set(true);
    const call: Observable<unknown> = p.kind === 'paid' ? this.api.markOrderPaid(p.order.id, text) : this.api.cancelOrder(p.order.id, text);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.busy.set(false);
        this.pending.set(null);
        this.toast.success(p.kind === 'paid' ? 'Marked as paid.' : 'Order cancelled.');
        this.list.load();
      },
      error: (e) => {
        this.busy.set(false);
        this.toast.error(e?.error?.error?.message || 'Action failed.');
      },
    });
  }

  protected money(o: AdminBillingOrder): string {
    return o.currency === 'VND' ? `${o.amount.toLocaleString('vi-VN')}đ` : `$${(o.amount / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  }

  protected item(o: AdminBillingOrder): string {
    if (o.kind === 'credits') return `${(o.credits ?? 0).toLocaleString()} credits`;
    return `${(o.plan ?? '').replace(/^./, (c) => c.toUpperCase())} · ${o.cycle === 'annual' ? '12 mo' : '1 mo'} · ${o.seats} seats`;
  }

  protected badge(status: string): BadgeVariant {
    return status === 'paid' ? 'success' : status === 'pending' ? 'warning' : 'neutral';
  }
}
