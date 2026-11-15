import { DatePipe, UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AdminWorkspaceDetail } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { formatBytes } from '@core/format';
import { BadgeComponent, ButtonComponent, ErrorBannerComponent, PageHeaderComponent, SkeletonLoaderComponent, StatCardComponent } from '@shared/index';

@Component({
  selector: 'app-admin-workspace-detail',
  imports: [DatePipe, UpperCasePipe, RouterLink, PageHeaderComponent, ErrorBannerComponent, SkeletonLoaderComponent, StatCardComponent, BadgeComponent, ButtonComponent],
  template: `
    @if (error()) {
      <app-error-banner [message]="error()" (retried)="load()" />
    } @else if (!detail()) {
      <app-skeleton-loader variant="card" [count]="4" />
    } @else if (detail(); as d) {
      <app-page-header [title]="d.name">
        <div actions class="row">
          <app-badge variant="info">{{ d.plan_tier | uppercase }}</app-badge>
          <app-button variant="secondary" size="sm" routerLink="/workspaces">Back</app-button>
        </div>
      </app-page-header>
      <section class="kpis">
        <app-stat-card label="Members" [value]="d.member_count + (d.max_members ? ' / ' + d.max_members : '')" />
        <app-stat-card label="Projects" [value]="d.project_count" />
        <app-stat-card label="Storage" [value]="bytes(d.storage_bytes) + (d.storage_limit_bytes ? ' / ' + bytes(d.storage_limit_bytes) : '')" />
      </section>
      <section class="panel">
        <dl class="kv">
          <dt>Owner</dt><dd>{{ d.owner_name || '—' }} <span class="mono">{{ d.owner_email }}</span></dd>
          <dt>Slug</dt><dd class="mono">{{ d.slug }}</dd>
          <dt>ID</dt><dd class="mono">{{ d.id }}</dd>
          <dt>SSO</dt><dd>{{ d.sso_enabled ? 'On' : 'Off' }}</dd>
          <dt>Plan expires</dt><dd>{{ d.plan_expires_at ? (d.plan_expires_at | date: 'mediumDate') : '—' }}</dd>
          <dt>Created</dt><dd>{{ d.created_at | date: 'medium' }}</dd>
        </dl>
      </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminWorkspaceDetailComponent implements OnInit {
  private readonly api = inject(AdminApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly id = input.required<string>();
  protected readonly detail = signal<AdminWorkspaceDetail | null>(null);
  protected readonly error = signal('');
  protected readonly bytes = formatBytes;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    this.api
      .workspaceDetail(this.id())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (d) => this.detail.set(d), error: () => this.error.set('Workspace not found.') });
  }
}
