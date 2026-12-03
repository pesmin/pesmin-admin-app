import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { map, tap } from 'rxjs';
import { Incident, IncidentStatus, PlatformAdmin, TicketPriority } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { AuthService } from '@core/services/auth.service';
import { pagedList } from '@core/paged-list';
import {
  BadgeComponent, BadgeVariant, DrawerComponent, EmptyStateComponent, ErrorBannerComponent, PageHeaderComponent,
  PagerComponent, SkeletonLoaderComponent, StatCardComponent, ToastService,
} from '@shared/index';

const STATUSES: IncidentStatus[] = ['open', 'investigating', 'resolved', 'ignored'];
const PRIORITIES: TicketPriority[] = ['low', 'normal', 'high', 'urgent'];
const label = (v: string) => v.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

/**
 * Server errors the platform recorded on its own (HTTP 5xx and panics), grouped so a repeating fault is one row with a
 * count. Rows never name a user: use the request id to find the matching server log line.
 */
@Component({
  selector: 'app-incidents',
  imports: [
    FormsModule, DatePipe, PageHeaderComponent, ErrorBannerComponent, BadgeComponent, DrawerComponent, EmptyStateComponent,
    PagerComponent, SkeletonLoaderComponent, StatCardComponent,
  ],
  template: `
    <app-page-header title="Incidents" />
    @if (list.error()) { <app-error-banner [message]="list.error()" (retried)="list.load()" /> }

    <section class="kpis">
      <app-stat-card icon="alert-triangle" label="Need attention" [value]="active()" [tone]="active() ? 'danger' : 'brand'" />
    </section>

    <section class="panel">
      <div class="row toolbar">
        <select class="sel" aria-label="Status" [ngModel]="filter()" (ngModelChange)="filter.set($event); list.search()">
          <option value="active">Open and investigating</option>
          <option value="all">All</option>
          @for (s of statuses; track s) { <option [value]="s">{{ label(s) }}</option> }
        </select>
        <span class="muted">{{ list.range() }}</span>
      </div>
      @if (list.loading()) {
        <app-skeleton-loader variant="table-row" [count]="6" />
      } @else {
        <div class="scroll">
          <table>
            <thead><tr><th>Error</th><th>Status</th><th>Priority</th><th>Times</th><th>Last seen</th><th>Assignee</th></tr></thead>
            <tbody>
              @for (i of list.items(); track i.id) {
                <tr class="clickable" (click)="open(i.id)">
                  <td>
                    <div class="strong"><span class="mono">{{ i.method }}</span> {{ i.route }}</div>
                    <div class="mono">{{ i.status_code }}{{ i.kind === 'panic' ? ' · panic' : '' }}@if (i.message) { · {{ i.message }} }</div>
                  </td>
                  <td><app-badge [variant]="statusVariant(i.status)">{{ label(i.status) }}</app-badge></td>
                  <td><span class="prio" [attr.data-p]="i.priority">{{ label(i.priority) }}</span></td>
                  <td>{{ i.occurrences }}</td>
                  <td>{{ i.last_seen_at | date: 'short' }}</td>
                  <td>{{ i.assigned_to || '—' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="6"><app-empty-state message="No incidents. Nothing has failed on the server." /></td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [hasPrev]="list.hasPrev()" [hasNext]="list.hasNext()" (prevClicked)="list.move(-1)" (nextClicked)="list.move(1)" />
      }
    </section>

    <app-drawer [isOpen]="detail() !== null" [title]="detail() ? detail()!.method + ' ' + detail()!.route : ''" width="640px" (closed)="detail.set(null)">
      @if (detail(); as d) {
        <div class="stack">
          <div class="row">
            <select class="sel" aria-label="Status" [disabled]="!canEdit()" [ngModel]="d.status" (ngModelChange)="setStatus($event)">
              @for (s of statuses; track s) { <option [value]="s">{{ label(s) }}</option> }
            </select>
            <select class="sel" aria-label="Priority" [disabled]="!canEdit()" [ngModel]="d.priority" (ngModelChange)="setPriority($event)">
              @for (p of priorities; track p) { <option [value]="p">{{ label(p) }}</option> }
            </select>
            <select class="sel" aria-label="Assignee" [disabled]="!canEdit()" [ngModel]="d.assigned_admin_id || ''" (ngModelChange)="assign($event)">
              <option value="">Unassigned</option>
              @for (a of admins(); track a.id) { <option [value]="a.id">{{ a.display_name }}</option> }
            </select>
          </div>

          <section class="panel">
            <dl class="kv">
              <dt>Response</dt><dd>{{ d.status_code }}{{ d.kind === 'panic' ? ' (panic)' : '' }}</dd>
              <dt>Times seen</dt><dd>{{ d.occurrences }}</dd>
              <dt>First seen</dt><dd>{{ d.first_seen_at | date: 'medium' }}</dd>
              <dt>Last seen</dt><dd>{{ d.last_seen_at | date: 'medium' }}</dd>
              <dt>Last request id</dt><dd class="mono">{{ d.last_request_id || '—' }}</dd>
              <dt>Version</dt><dd class="mono">{{ d.app_version || '—' }} · {{ d.environment || '—' }}</dd>
            </dl>
          </section>

          <section class="panel">
            <h2 class="panel-title">Cause</h2>
            <div class="msg"><div class="body">{{ d.message || 'The server did not record a cause. Use the request id to find the log line.' }}</div></div>
          </section>

          @if (d.stack) {
            <section class="panel">
              <h2 class="panel-title">Stack</h2>
              <pre class="stack-trace">{{ d.stack }}</pre>
            </section>
          }
        </div>
      }
    </app-drawer>
  `,
  styles: `
    .toolbar { padding: 10px 14px; align-items: center; justify-content: space-between; }
    .prio::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: #A1A1AA; }
    .prio[data-p='urgent']::before { background: var(--color-brand-danger); }
    .prio[data-p='high']::before { background: var(--color-brand-warning); }
    .prio[data-p='normal']::before { background: var(--color-teal-400); }
    .msg { padding: 10px 14px; }
    .msg .body { white-space: pre-wrap; word-break: break-word; }
    .stack-trace { margin: 0; padding: 10px 14px; max-height: 320px; overflow: auto; font: 12px/1.5 ui-monospace, monospace; white-space: pre-wrap; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IncidentsComponent {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statuses = STATUSES;
  protected readonly priorities = PRIORITIES;
  protected readonly label = label;

  protected readonly filter = signal('active');
  protected readonly active = signal(0);
  protected readonly list = pagedList<Incident>((limit, offset) =>
    this.api.incidents(this.filter(), limit, offset).pipe(
      tap((r) => this.active.set(r.active)),
      map((r) => ({ items: r.items, total: r.total })),
    ),
  );

  protected readonly admins = signal<PlatformAdmin[]>([]);
  protected readonly detail = signal<Incident | null>(null);
  protected readonly canEdit = computed(() => ['owner', 'support'].includes(this.auth.user()?.role ?? ''));

  constructor() {
    this.list.load();
    this.api.platformAdmins().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((a) => this.admins.set(a));
  }

  protected statusVariant(s: IncidentStatus): BadgeVariant {
    return s === 'open' ? 'danger' : s === 'investigating' ? 'warning' : s === 'resolved' ? 'success' : 'neutral';
  }

  protected open(id: string): void {
    this.api.incident(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => this.detail.set(d),
      error: () => this.toast.error('Could not load incident.'),
    });
  }

  protected setStatus(status: IncidentStatus): void {
    this.update((d) => this.api.setIncidentStatus(d.id, status), (d) => ({ ...d, status }), 'Could not update status.');
  }

  protected setPriority(priority: TicketPriority): void {
    this.update((d) => this.api.setIncidentPriority(d.id, priority), (d) => ({ ...d, priority }), 'Could not update priority.');
  }

  protected assign(adminId: string): void {
    this.update(
      (d) => this.api.assignIncident(d.id, adminId || null),
      (d) => ({ ...d, assigned_admin_id: adminId || null, assigned_to: this.admins().find((a) => a.id === adminId)?.display_name }),
      'Could not assign incident.',
    );
  }

  private update(
    call: (d: Incident) => import('rxjs').Observable<unknown>,
    next: (d: Incident) => Incident,
    errorMessage: string,
  ): void {
    const d = this.detail();
    if (!d) return;
    call(d).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.detail.set(next(d));
        this.list.load();
      },
      error: () => this.toast.error(errorMessage),
    });
  }
}
