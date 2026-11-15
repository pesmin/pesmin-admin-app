import { DatePipe, UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MoneyAmount, Revenue } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { ButtonComponent, EmptyStateComponent, ErrorBannerComponent, PageHeaderComponent, SkeletonLoaderComponent, StatCardComponent } from '@shared/index';

/** Minor units: USD is stored in cents, VND in dong. Currencies are shown side by side, never converted. */
export function formatMoney(amount: number, currency: string): string {
  return currency === 'VND'
    ? `${Math.round(amount).toLocaleString('vi-VN')}đ`
    : new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount / 100);
}

@Component({
  selector: 'app-admin-revenue',
  imports: [DatePipe, UpperCasePipe, RouterLink, PageHeaderComponent, ButtonComponent, ErrorBannerComponent, SkeletonLoaderComponent, StatCardComponent, EmptyStateComponent],
  template: `
    <app-page-header title="Revenue">
      <app-button actions variant="secondary" size="sm" [loading]="loading()" (clicked)="load()">Refresh</app-button>
    </app-page-header>
    @if (error()) { <app-error-banner [message]="error()" (retried)="load()" /> }

    @if (!data()) {
      <app-skeleton-loader variant="card" [count]="6" />
    } @else if (data(); as r) {
      @for (c of currencies(); track c) {
        <section class="panel">
          <h2 class="panel-title">{{ c }}</h2>
          <dl class="metrics">
            <div><dt>MRR</dt><dd>{{ money(mrrTotal(c), c) }}</dd></div>
            <div><dt>ARR</dt><dd>{{ money(mrrTotal(c) * 12, c) }}</dd></div>
            <div><dt>Paid this month</dt><dd>{{ money(sum(r.paid_this_month, c), c) }}</dd></div>
            <div><dt>Paid last month</dt><dd>{{ money(sum(r.paid_last_month, c), c) }}</dd></div>
            <div><dt>Pending</dt><dd>{{ money(sum(r.pending_orders, c), c) }}</dd></div>
          </dl>
        </section>
      }
      <section class="kpis spaced">
        <app-stat-card icon="building" label="Paying workspaces" [value]="payingTotal()" />
        <app-stat-card icon="user-plus" label="New paying (30d)" [value]="r.new_paying_30d" />
        <app-stat-card icon="alert-circle" tone="warn" label="Expired (30d)" [value]="r.expired_30d" />
        <app-stat-card icon="file-text" label="Pending orders" [value]="r.pending_count" link="/billing-orders" />
      </section>

      <section class="panel">
        <h2 class="panel-title">MRR by plan</h2>
        <table>
          <thead><tr><th>Plan</th><th>Currency</th><th class="num">Workspaces</th><th class="num">MRR</th></tr></thead>
          <tbody>
            @for (m of r.mrr; track m.currency + m.plan) {
              <tr><td>{{ m.plan | uppercase }}</td><td>{{ m.currency }}</td><td class="num">{{ m.customers }}</td><td class="num">{{ money(m.monthly, m.currency) }}</td></tr>
            } @empty {
              <tr><td colspan="4"><app-empty-state message="No paid plans yet." /></td></tr>
            }
          </tbody>
        </table>
      </section>

      <section class="panel">
        <h2 class="panel-title">Expiring in 30 days</h2>
        <table>
          <thead><tr><th>Workspace</th><th>Plan</th><th>Owner</th><th>Expires</th></tr></thead>
          <tbody>
            @for (e of r.expiring_soon; track e.workspace_id) {
              <tr>
                <td><a class="strong" [routerLink]="['/workspaces', e.workspace_id]">{{ e.workspace_name }}</a></td>
                <td>{{ e.plan | uppercase }}</td>
                <td class="mono">{{ e.owner_email || '—' }}</td>
                <td>{{ e.expires_at | date: 'mediumDate' }}</td>
              </tr>
            } @empty {
              <tr><td colspan="4"><app-empty-state message="Nothing expires soon." /></td></tr>
            }
          </tbody>
        </table>
      </section>
      <p class="muted">MRR counts each workspace's latest paid plan order (annual ÷ 12). Credit packs are excluded.</p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminRevenueComponent {
  private readonly api = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly data = signal<Revenue | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly money = formatMoney;

  protected readonly currencies = computed(() => {
    const r = this.data();
    if (!r) return [];
    const set = new Set([...r.mrr, ...r.paid_this_month, ...r.paid_last_month, ...r.pending_orders].map((x) => x.currency));
    return [...set].sort();
  });
  protected readonly payingTotal = computed(() => this.data()?.mrr.reduce((n, m) => n + m.customers, 0) ?? 0);

  constructor() {
    this.load();
  }

  protected mrrTotal(currency: string): number {
    return (this.data()?.mrr ?? []).filter((m) => m.currency === currency).reduce((n, m) => n + m.monthly, 0);
  }

  protected sum(list: MoneyAmount[], currency: string): number {
    return list.find((x) => x.currency === currency)?.amount ?? 0;
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.revenue().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => { this.data.set(r); this.loading.set(false); },
      error: () => { this.error.set('Failed to load.'); this.loading.set(false); },
    });
  }
}
