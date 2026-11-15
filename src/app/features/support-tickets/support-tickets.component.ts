import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { map, tap } from 'rxjs';
import {
  CannedResponse, PlatformAdmin, SupportMetrics, SupportTicket, SupportTicketDetail, TicketPriority,
} from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { AuthService } from '@core/services/auth.service';
import { pagedList } from '@core/paged-list';
import {
  BadgeComponent, BadgeVariant, ButtonComponent, DrawerComponent, EmptyStateComponent, ErrorBannerComponent,
  PageHeaderComponent, PagerComponent, SkeletonLoaderComponent, StatCardComponent, TableToolbarComponent, ToastService,
} from '@shared/index';

const STATUSES = ['open', 'under_review', 'planned', 'in_progress', 'resolved', 'closed'];
const CATEGORIES = ['bug', 'feature_request', 'ux', 'praise'];
const PRIORITIES: TicketPriority[] = ['low', 'normal', 'high', 'urgent'];
const label = (v: string) => v.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

@Component({
  selector: 'app-support-tickets',
  imports: [
    FormsModule, DatePipe, PageHeaderComponent, ErrorBannerComponent, TableToolbarComponent, BadgeComponent, ButtonComponent,
    DrawerComponent, EmptyStateComponent, PagerComponent, SkeletonLoaderComponent, StatCardComponent,
  ],
  template: `
    <app-page-header title="Support" />
    @if (list.error()) { <app-error-banner [message]="list.error()" (retried)="list.load()" /> }

    @if (metrics(); as m) {
      <section class="kpis">
        <app-stat-card icon="message-square" label="Needs reply" [value]="m.awaiting" [tone]="m.awaiting ? 'warn' : 'brand'" />
        <app-stat-card icon="alert-triangle" label="SLA breached" [value]="m.breached" [tone]="m.breached ? 'danger' : 'brand'" />
        <app-stat-card icon="clock" label="Median first reply (30d)" [value]="m.median_first_response_hours === null ? '—' : m.median_first_response_hours.toFixed(1) + ' h'" />
      </section>
    }

    <section class="panel">
      <app-table-toolbar placeholder="Search title, text or email" [searchQuery]="query()" (searchQueryChange)="query.set($event)" (searchSubmitted)="list.search()" [count]="list.range()">
        <div filters class="row">
          <select class="sel" aria-label="Queue" [ngModel]="queue()" (ngModelChange)="queue.set($event); list.search()">
            <option value="all">All tickets</option><option value="awaiting">Needs reply</option><option value="breached">SLA breached</option>
          </select>
          <select class="sel" aria-label="Status" [ngModel]="status()" (ngModelChange)="status.set($event); list.search()">
            <option value="all">Any status</option>
            @for (s of statuses; track s) { <option [value]="s">{{ label(s) }}</option> }
          </select>
          <select class="sel" aria-label="Category" [ngModel]="category()" (ngModelChange)="category.set($event); list.search()">
            <option value="all">Any category</option>
            @for (c of categories; track c) { <option [value]="c">{{ label(c) }}</option> }
          </select>
          <select class="sel" aria-label="Assignee" [ngModel]="assigned()" (ngModelChange)="assigned.set($event); list.search()">
            <option value="all">Anyone</option><option value="me">Me</option><option value="unassigned">Unassigned</option>
          </select>
        </div>
      </app-table-toolbar>
      @if (list.loading()) {
        <app-skeleton-loader variant="table-row" [count]="6" />
      } @else {
        <div class="scroll">
          <table>
            <thead><tr><th>Ticket</th><th>From</th><th>Priority</th><th>SLA</th><th>Status</th><th>Assignee</th><th>Created</th></tr></thead>
            <tbody>
              @for (t of list.items(); track t.id) {
                <tr class="clickable" (click)="open(t.id)">
                  <td>
                    <div class="strong">{{ t.title }}</div>
                    <div class="mono">{{ label(t.category) }} · {{ t.workspace_name || '—' }}</div>
                  </td>
                  <td class="mono">{{ t.user_email || '—' }}</td>
                  <td><span class="prio" [attr.data-p]="t.priority">{{ label(t.priority) }}</span></td>
                  <td><app-badge [variant]="slaVariant(t)">{{ slaText(t) }}</app-badge></td>
                  <td>{{ label(t.status) }}@if (t.awaiting_staff) { <span class="muted"> · needs reply</span> }</td>
                  <td>{{ t.assigned_admin_name || '—' }}</td>
                  <td>{{ t.created_at | date: 'mediumDate' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="7"><app-empty-state message="No tickets." /></td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [hasPrev]="list.hasPrev()" [hasNext]="list.hasNext()" (prevClicked)="list.move(-1)" (nextClicked)="list.move(1)" />
      }
    </section>

    <app-drawer [isOpen]="detail() !== null" [title]="detail()?.title ?? ''" width="600px" (closed)="detail.set(null)">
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
              <dt>From</dt><dd>{{ d.user_name || '—' }} <span class="mono">{{ d.user_email }}</span></dd>
              <dt>Workspace</dt><dd>{{ d.workspace_name || '—' }}</dd>
              <dt>Created</dt><dd>{{ d.created_at | date: 'medium' }}</dd>
              <dt>Reply due</dt><dd>{{ d.sla_due_at | date: 'medium' }} <app-badge [variant]="slaVariant(d)">{{ slaText(d) }}</app-badge></dd>
              @for (x of diagnostics(); track x[0]) { <dt>{{ x[0] }}</dt><dd class="mono">{{ x[1] }}</dd> }
            </dl>
          </section>

          <section class="panel">
            <h2 class="panel-title">Conversation</h2>
            <div class="msg">
              <div class="mono">{{ d.user_name || 'Customer' }} · {{ d.created_at | date: 'short' }}</div>
              <div class="body">{{ d.description }}</div>
            </div>
            @for (r of d.replies; track r.id) {
              <div class="msg" [class.staff]="r.author_kind === 'staff'">
                <div class="mono">{{ r.author_kind === 'staff' ? r.author_name + ' (staff)' : r.author_name || 'Customer' }} · {{ r.created_at | date: 'short' }}</div>
                <div class="body">{{ r.body }}</div>
              </div>
            }
            @if (canEdit()) {
              <div class="panel-body stack">
                <div class="row">
                  <select class="sel" aria-label="Template" [ngModel]="templateId()" (ngModelChange)="useTemplate($event)">
                    <option value="">Insert template…</option>
                    @for (t of templates(); track t.id) { <option [value]="t.id">{{ t.title }}</option> }
                  </select>
                  @if (templateId()) { <app-button variant="ghost" size="sm" (clicked)="removeTemplate()">Delete template</app-button> }
                </div>
                <textarea class="textarea" rows="4" maxlength="5000" aria-label="Reply" [ngModel]="reply()" (ngModelChange)="reply.set($event)"></textarea>
                <div class="row between">
                  <span class="muted">The customer sees this reply in their ticket and by email.</span>
                  <app-button variant="primary" size="sm" [loading]="sending()" [disabled]="!reply().trim()" (clicked)="sendReply()">Send reply</app-button>
                </div>
                @if (reply().trim()) {
                  <div class="row">
                    <input class="input" aria-label="Template name" placeholder="Template name" [ngModel]="templateName()" (ngModelChange)="templateName.set($event)" />
                    <app-button variant="secondary" size="sm" [disabled]="!templateName().trim()" (clicked)="saveTemplate()">Save as template</app-button>
                  </div>
                }
              </div>
            }
          </section>

          <section class="panel">
            <h2 class="panel-title">Internal notes</h2>
            @for (n of d.notes; track n.id) {
              <div class="msg"><div class="mono">{{ n.admin_name }} · {{ n.created_at | date: 'short' }}</div><div class="body">{{ n.body }}</div></div>
            }
            @if (canEdit()) {
              <div class="panel-body stack">
                <textarea class="textarea" rows="2" aria-label="Internal note" [ngModel]="note()" (ngModelChange)="note.set($event)"></textarea>
                <div><app-button variant="secondary" size="sm" [disabled]="!note().trim()" (clicked)="addNote()">Add note</app-button></div>
              </div>
            }
          </section>
        </div>
      }
    </app-drawer>
  `,
  styles: `
    .prio::before { content: ''; display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: #A1A1AA; }
    .prio[data-p='urgent']::before { background: var(--color-brand-danger); }
    .prio[data-p='high']::before { background: var(--color-brand-warning); }
    .prio[data-p='normal']::before { background: var(--color-teal-400); }
    .msg { padding: 10px 14px; border-bottom: 1px solid #F4F4F5; }
    .msg.staff { background: var(--color-teal-50); }
    .msg .body { white-space: pre-wrap; margin-top: 2px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupportTicketsComponent {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly statuses = STATUSES;
  protected readonly categories = CATEGORIES;
  protected readonly priorities = PRIORITIES;
  protected readonly label = label;

  protected readonly query = signal('');
  protected readonly queue = signal('all');
  protected readonly status = signal('all');
  protected readonly category = signal('all');
  protected readonly assigned = signal('all');
  protected readonly metrics = signal<SupportMetrics | null>(null);
  protected readonly list = pagedList<SupportTicket>((limit, offset) => {
    const assignee = this.assigned() === 'me' ? (this.auth.user()?.id ?? 'all') : this.assigned();
    return this.api.feedback(this.status(), this.category(), assignee, this.queue(), this.query(), limit, offset).pipe(
      tap((r) => this.metrics.set(r.metrics)),
      map((r) => ({ items: r.items, total: r.total ?? r.counts.total })),
    );
  });

  protected readonly admins = signal<PlatformAdmin[]>([]);
  protected readonly templates = signal<CannedResponse[]>([]);
  protected readonly detail = signal<SupportTicketDetail | null>(null);
  protected readonly note = signal('');
  protected readonly reply = signal('');
  protected readonly sending = signal(false);
  protected readonly templateId = signal('');
  protected readonly templateName = signal('');
  protected readonly canEdit = computed(() => ['owner', 'support'].includes(this.auth.user()?.role ?? ''));
  protected readonly diagnostics = computed(() => Object.entries(this.detail()?.system_info ?? {}).map(([k, v]) => [k, String(v)]));

  constructor() {
    this.list.load();
    this.api.platformAdmins().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((a) => this.admins.set(a));
    this.loadTemplates();
  }

  protected slaVariant(t: Pick<SupportTicket, 'sla_state'>): BadgeVariant {
    return t.sla_state === 'breached' ? 'danger' : t.sla_state === 'pending' ? 'warning' : t.sla_state === 'met' ? 'success' : 'neutral';
  }

  protected slaText(t: Pick<SupportTicket, 'sla_state' | 'sla_due_at'>): string {
    if (t.sla_state === 'pending') {
      const hours = Math.max(0, Math.round((new Date(t.sla_due_at).getTime() - Date.now()) / 3_600_000));
      return `Due in ${hours}h`;
    }
    return { breached: 'Breached', met: 'Met', none: '—' }[t.sla_state as 'breached' | 'met' | 'none'];
  }

  protected open(id: string): void {
    this.note.set('');
    this.reply.set('');
    this.api.feedbackDetail(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => this.detail.set(d),
      error: () => this.toast.error('Could not load ticket.'),
    });
  }

  protected setStatus(status: string): void {
    this.update((d) => this.api.updateFeedbackStatus(d.id, status), (d) => ({ ...d, status }), 'Could not update status.');
  }

  protected setPriority(priority: TicketPriority): void {
    this.update((d) => this.api.setTicketPriority(d.id, priority), (d) => ({ ...d, priority }), 'Could not update priority.');
  }

  protected assign(adminId: string): void {
    this.update(
      (d) => this.api.assignFeedback(d.id, adminId || null),
      (d) => ({ ...d, assigned_admin_id: adminId || null, assigned_admin_name: this.admins().find((a) => a.id === adminId)?.display_name }),
      'Could not assign ticket.',
    );
  }

  protected addNote(): void {
    const d = this.detail();
    if (!d) return;
    this.api.addFeedbackNote(d.id, this.note().trim()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (n) => {
        this.detail.set({ ...d, notes: [...d.notes, n] });
        this.note.set('');
      },
      error: () => this.toast.error('Could not add note.'),
    });
  }

  protected sendReply(): void {
    const d = this.detail();
    if (!d) return;
    this.sending.set(true);
    this.api.replyToTicket(d.id, this.reply().trim()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (r) => {
        this.sending.set(false);
        this.reply.set('');
        this.templateId.set('');
        this.detail.set({ ...d, replies: [...d.replies, r], status: d.status === 'open' ? 'under_review' : d.status, awaiting_staff: false });
        this.list.load();
      },
      error: () => {
        this.sending.set(false);
        this.toast.error('Could not send reply.');
      },
    });
  }

  protected useTemplate(id: string): void {
    this.templateId.set(id);
    const t = this.templates().find((x) => x.id === id);
    if (t) this.reply.set(t.body);
  }

  protected saveTemplate(): void {
    this.api.createCannedResponse(this.templateName().trim(), this.reply().trim()).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.templateName.set('');
        this.loadTemplates();
        this.toast.success('Template saved.');
      },
      error: () => this.toast.error('Could not save template.'),
    });
  }

  protected removeTemplate(): void {
    const id = this.templateId();
    this.api.deleteCannedResponse(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.templateId.set('');
        this.loadTemplates();
      },
      error: () => this.toast.error('Could not delete template.'),
    });
  }

  private loadTemplates(): void {
    this.api.cannedResponses().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((t) => this.templates.set(t));
  }

  private update(
    call: (d: SupportTicketDetail) => import('rxjs').Observable<unknown>,
    next: (d: SupportTicketDetail) => SupportTicketDetail,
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
