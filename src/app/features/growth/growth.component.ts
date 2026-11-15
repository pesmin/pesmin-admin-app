import { DatePipe, UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Growth } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { formatBytes } from '@core/format';
import { BadgeComponent, ButtonComponent, EmptyStateComponent, ErrorBannerComponent, PageHeaderComponent, SkeletonLoaderComponent } from '@shared/index';

const STEP_LABELS: Record<string, string> = {
  signed_up: 'Signed up',
  email_verified: 'Verified email',
  created_workspace: 'Created a workspace',
  invited_teammate: 'Invited a teammate',
  created_project: 'Created a project',
  created_issue: 'Created an item',
  returned_next_day: 'Came back after day 1',
};

/** Share of a cohort, as a 0-1 number for shading. */
export const share = (n: number | null, size: number): number => (n === null || size === 0 ? 0 : n / size);

@Component({
  selector: 'app-admin-growth',
  imports: [DatePipe, UpperCasePipe, FormsModule, RouterLink, PageHeaderComponent, ButtonComponent, ErrorBannerComponent, SkeletonLoaderComponent, EmptyStateComponent, BadgeComponent],
  template: `
    <app-page-header title="Growth">
      <div actions class="row">
        <select class="sel" aria-label="Range" [ngModel]="days()" (ngModelChange)="days.set(+$event); load()">
          <option [value]="7">Sign-ups, 7 days</option><option [value]="30">Sign-ups, 30 days</option><option [value]="90">Sign-ups, 90 days</option>
        </select>
        <app-button variant="secondary" size="sm" [loading]="loading()" (clicked)="load()">Refresh</app-button>
      </div>
    </app-page-header>
    @if (error()) { <app-error-banner [message]="error()" (retried)="load()" /> }

    @if (!data()) {
      <app-skeleton-loader variant="card" [count]="4" />
    } @else if (data(); as g) {
      @if (g.signup_spike.is_spike) {
        <div class="panel panel-body">
          <app-badge variant="danger">Sign-up spike</app-badge>
          {{ g.signup_spike.last_24h }} accounts in 24h, usually {{ g.signup_spike.daily_avg_14d.toFixed(1) }} per day.
        </div>
      }

      <section class="panel">
        <h2 class="panel-title">Activation funnel</h2>
        <div class="panel-body stack">
          @for (f of g.funnel; track f.key) {
            <div class="step">
              <span>{{ label(f.key) }}</span>
              <div class="track"><i [style.width.%]="pct(f.count)"></i></div>
              <span class="tabular">{{ f.count }} <span class="muted">· {{ pct(f.count).toFixed(0) }}%</span></span>
            </div>
          }
        </div>
      </section>

      <section class="panel">
        <h2 class="panel-title">Weekly retention (signed in again)</h2>
        <div class="scroll">
          <table>
            <thead><tr><th>Cohort week</th><th class="num">Users</th><th class="num">Week 1</th><th class="num">Week 2</th><th class="num">Week 3</th><th class="num">Week 4</th></tr></thead>
            <tbody>
              @for (c of g.cohorts; track c.week_start) {
                <tr>
                  <td>{{ c.week_start | date: 'mediumDate' }}</td>
                  <td class="num">{{ c.size }}</td>
                  @for (r of c.retained; track $index) {
                    <td class="num" [style.background]="shade(r, c.size)">{{ r === null ? '—' : (share(r, c.size) * 100).toFixed(0) + '%' }}</td>
                  }
                </tr>
              } @empty {
                <tr><td colspan="6"><app-empty-state message="No cohorts yet." /></td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel">
        <h2 class="panel-title">Near plan limit (80%+)</h2>
        <table>
          <thead><tr><th>Workspace</th><th>Plan</th><th>Limit</th><th class="num">Used</th></tr></thead>
          <tbody>
            @for (a of g.near_quota; track a.workspace_id + a.resource) {
              <tr>
                <td><a class="strong" [routerLink]="['/workspaces', a.workspace_id]">{{ a.workspace_name }}</a></td>
                <td>{{ a.plan | uppercase }}</td>
                <td>{{ a.resource === 'members' ? 'Members' : 'Storage' }}</td>
                <td class="num">{{ a.resource === 'members' ? a.used + ' / ' + a.limit : bytes(a.used) + ' / ' + bytes(a.limit) }}</td>
              </tr>
            } @empty {
              <tr><td colspan="4"><app-empty-state message="No workspace is close to a limit." /></td></tr>
            }
          </tbody>
        </table>
      </section>

      <section class="panel">
        <h2 class="panel-title">Paid workspaces with no sign-in for 14 days</h2>
        <table>
          <thead><tr><th>Workspace</th><th>Plan</th><th>Last sign-in</th></tr></thead>
          <tbody>
            @for (a of g.inactive_paid; track a.workspace_id) {
              <tr>
                <td><a class="strong" [routerLink]="['/workspaces', a.workspace_id]">{{ a.workspace_name }}</a></td>
                <td>{{ a.plan | uppercase }}</td>
                <td>{{ a.last_active_at ? (a.last_active_at | date: 'mediumDate') : 'Never' }}</td>
              </tr>
            } @empty {
              <tr><td colspan="3"><app-empty-state message="All paid workspaces are active." /></td></tr>
            }
          </tbody>
        </table>
      </section>
    }
  `,
  styles: `
    .step { display: grid; grid-template-columns: 200px 1fr 110px; gap: 12px; align-items: center; }
    .track { height: 8px; background: var(--color-surface-hover); border-radius: 4px; overflow: hidden; }
    .track i { display: block; height: 100%; background: var(--color-teal-500); }
    @media (max-width: 640px) { .step { grid-template-columns: 1fr; gap: 4px; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminGrowthComponent {
  private readonly api = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly data = signal<Growth | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly days = signal(30);
  protected readonly bytes = formatBytes;
  protected readonly share = share;
  private readonly top = computed(() => Math.max(1, this.data()?.funnel[0]?.count ?? 1));

  constructor() {
    this.load();
  }

  protected label(key: string): string {
    return STEP_LABELS[key] ?? key;
  }

  protected pct(count: number): number {
    return (count / this.top()) * 100;
  }

  protected shade(n: number | null, size: number): string {
    return n === null ? 'transparent' : `rgba(15, 111, 108, ${(share(n, size) * 0.35).toFixed(2)})`;
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.growth(this.days()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (g) => { this.data.set(g); this.loading.set(false); },
      error: () => { this.error.set('Failed to load.'); this.loading.set(false); },
    });
  }
}
