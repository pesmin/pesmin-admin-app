import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AdminStats } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { ButtonComponent, ErrorBannerComponent, PageHeaderComponent, SkeletonLoaderComponent, StatCardComponent } from '@shared/index';

@Component({
  selector: 'app-admin-dashboard',
  imports: [FormsModule, PageHeaderComponent, ButtonComponent, ErrorBannerComponent, StatCardComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header title="Overview">
      <div actions class="row">
        <select class="sel" aria-label="Range" [ngModel]="range()" (ngModelChange)="range.set(+$event); load()">
          <option [value]="7">7 days</option><option [value]="14">14 days</option><option [value]="30">30 days</option><option [value]="90">90 days</option>
        </select>
        <app-button variant="secondary" size="sm" [loading]="loading()" (clicked)="load()">Refresh</app-button>
      </div>
    </app-page-header>
    @if (error()) { <app-error-banner [message]="error()" (retried)="load()" /> }

    @if (!stats()) {
      <app-skeleton-loader variant="card" [count]="6" />
    } @else if (stats(); as s) {
      <section class="kpis">
        <app-stat-card icon="users" label="Users" [value]="s.total_users.toLocaleString()" link="/users" />
        <app-stat-card icon="activity" label="Active today" [value]="(s.dau ?? 0).toLocaleString()" />
        <app-stat-card icon="activity" label="Active this week" [value]="(s.wau ?? 0).toLocaleString()" />
        <app-stat-card icon="activity" label="Active this month" [value]="(s.mau ?? 0).toLocaleString()" />
        <app-stat-card icon="user-plus" label="New users (7d)" [value]="s.new_users_7d.toLocaleString()" />
        <app-stat-card icon="building" label="Workspaces" [value]="s.total_workspaces.toLocaleString()" link="/workspaces" />
        <app-stat-card icon="ticket" label="Open tickets" [value]="s.open_feedback" link="/support-tickets" [tone]="s.open_feedback ? 'warn' : 'brand'" />
        <app-stat-card icon="user-x" label="Suspended users" [value]="s.suspended_users ?? 0" link="/users" [tone]="s.suspended_users ? 'danger' : 'brand'" />
      </section>
      <section class="panel">
        <h2 class="panel-title">New sign-ups per day</h2>
        <div class="panel-body">
          <div class="bars" role="img" [attr.aria-label]="'Daily sign-ups, last ' + range() + ' days'">
            @for (d of s.signups_14d; track d.day) {
              <div class="bar" [title]="d.day + ': ' + d.count"><i [style.height.%]="height(d.count)"></i></div>
            }
          </div>
          <div class="row between mono axis"><span>{{ s.signups_14d[0]?.day }}</span><span>{{ s.signups_14d[s.signups_14d.length - 1]?.day }}</span></div>
        </div>
      </section>
    }
  `,
  styles: `
    .bars { display: flex; align-items: flex-end; gap: 6px; height: 180px; padding-bottom: 6px; border-bottom: 1px solid var(--color-border-subtle); background: repeating-linear-gradient(to top, transparent 0, transparent 44px, #F4F4F5 44px, #F4F4F5 45px); }
    .bar { flex: 1; height: 100%; display: flex; align-items: flex-end; }
    .bar i { display: block; width: 100%; min-height: 3px; background: var(--color-teal-200); border-radius: 3px 3px 0 0; transition: background 120ms; }
    .bar:hover i, .bar:last-child i { background: var(--color-teal-500); }
    .axis { margin-top: 8px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardComponent {
  private readonly api = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly stats = signal<AdminStats | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly range = signal(14);
  private readonly max = computed(() => Math.max(1, ...(this.stats()?.signups_14d.map((d) => d.count) ?? [0])));

  constructor() {
    this.load();
  }

  protected height(count: number): number {
    return Math.round((count / this.max()) * 100);
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.stats(this.range()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (s) => { this.stats.set(s); this.loading.set(false); },
      error: () => { this.error.set('Failed to load.'); this.loading.set(false); },
    });
  }
}
