import { DatePipe, UpperCasePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { AdminPlanId, AdminWorkspaceSubscription } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { AuthService } from '@core/services/auth.service';
import { GIB, formatBytes } from '@core/format';
import { pagedList } from '@core/paged-list';
import {
  BadgeComponent, BadgeVariant, ButtonComponent, DrawerComponent, EmptyStateComponent, ErrorBannerComponent,
  PageHeaderComponent, PagerComponent, SkeletonLoaderComponent, TableToolbarComponent, ToastService,
} from '@shared/index';

const PLAN_BADGE: Record<string, BadgeVariant> = { enterprise: 'warning', business: 'info', pro: 'info', team: 'success' };

@Component({
  selector: 'app-admin-subscriptions',
  imports: [FormsModule, DatePipe, UpperCasePipe, PageHeaderComponent, TableToolbarComponent, ErrorBannerComponent, BadgeComponent, ButtonComponent, DrawerComponent, PagerComponent, EmptyStateComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header title="Subscriptions" />
    @if (list.error()) { <app-error-banner [message]="list.error()" (retried)="list.load()" /> }

    <section class="panel">
      <app-table-toolbar placeholder="Search workspace or owner" [searchQuery]="query()" (searchQueryChange)="query.set($event)" (searchSubmitted)="list.search()" [count]="list.range()">
        <div filters>
          <select class="sel" aria-label="Plan" [ngModel]="plan()" (ngModelChange)="plan.set($event); list.search()">
            <option value="all">All plans</option><option value="free">Free</option><option value="team">Team</option><option value="business">Business</option><option value="enterprise">Enterprise</option>
          </select>
        </div>
      </app-table-toolbar>
      @if (list.loading()) {
        <app-skeleton-loader variant="table-row" [count]="5" />
      } @else {
        <div class="scroll">
          <table>
            <thead><tr><th>Workspace</th><th>Owner</th><th>Plan</th><th class="num">Members</th><th class="num">Storage</th><th>Expires</th><th></th></tr></thead>
            <tbody>
              @for (s of list.items(); track s.workspace_id) {
                <tr>
                  <td><div class="strong">{{ s.workspace_name }}</div><div class="mono">{{ s.workspace_slug }}</div></td>
                  <td class="mono">{{ s.owner_email || '—' }}</td>
                  <td><app-badge [variant]="badge(s.plan)">{{ s.plan | uppercase }}</app-badge></td>
                  <td class="num">{{ s.member_count }}</td>
                  <td class="num">{{ bytes(s.storage_bytes) }} / {{ bytes(s.storage_limit_bytes) }}</td>
                  <td>{{ s.expires_at ? (s.expires_at | date: 'mediumDate') : '—' }}</td>
                  <td class="num">@if (canEdit()) { <app-button variant="secondary" size="sm" (clicked)="open(s)">Edit</app-button> }</td>
                </tr>
              } @empty {
                <tr><td colspan="7"><app-empty-state message="No subscriptions." /></td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [hasPrev]="list.hasPrev()" [hasNext]="list.hasNext()" (prevClicked)="list.move(-1)" (nextClicked)="list.move(1)" />
      }
    </section>

    <app-drawer [isOpen]="!!editing()" [title]="editing()?.workspace_name ?? ''" (closed)="editing.set(null)">
      <div class="stack">
        <div class="field"><label for="plan">Plan</label>
          <select id="plan" class="sel" [ngModel]="editPlan()" (ngModelChange)="editPlan.set($event)">
            <option value="free">Free</option><option value="team">Team</option><option value="business">Business</option><option value="enterprise">Enterprise</option>
          </select></div>
        <div class="field"><label for="seats">Seat cap (Enterprise)</label>
          <input id="seats" type="number" min="1" class="input" [ngModel]="seats()" (ngModelChange)="seats.set(+$event)" /></div>
        <div class="field"><label for="storage">Storage (GB)</label>
          <input id="storage" type="number" min="1" class="input" [ngModel]="storageGb()" (ngModelChange)="storageGb.set(+$event)" /></div>
        <div class="field"><label for="until">Paid until</label>
          <input id="until" type="date" class="input" [ngModel]="until()" (ngModelChange)="until.set($event)" /></div>
        <div class="field"><label for="credits">Add Pemi credits</label>
          <div class="row">
            <input id="credits" type="number" min="1" class="input" [ngModel]="credits()" (ngModelChange)="credits.set(+$event)" />
            <app-button variant="secondary" [loading]="granting()" [disabled]="!reasonOk()" (clicked)="grant()">Add</app-button>
          </div></div>
        <div class="field"><label for="why">Reason</label>
          <textarea id="why" class="textarea" rows="2" maxlength="500" [ngModel]="reason()" (ngModelChange)="reason.set($event)"></textarea></div>
        <div class="row">
          <app-button variant="secondary" (clicked)="editing.set(null)">Cancel</app-button>
          <app-button variant="primary" [loading]="saving()" [disabled]="!reasonOk()" (clicked)="save()">Save</app-button>
        </div>
      </div>
    </app-drawer>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSubscriptionsComponent {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly bytes = formatBytes;
  protected readonly query = signal('');
  protected readonly plan = signal('all');
  protected readonly list = pagedList<AdminWorkspaceSubscription>((limit, offset) => this.api.subscriptions(this.query(), this.plan(), limit, offset));
  protected readonly canEdit = computed(() => ['owner', 'billing'].includes(this.auth.user()?.role ?? ''));

  protected readonly editing = signal<AdminWorkspaceSubscription | null>(null);
  protected readonly editPlan = signal<AdminPlanId>('free');
  protected readonly seats = signal(10);
  protected readonly storageGb = signal(5);
  protected readonly until = signal('');
  protected readonly credits = signal(500);
  protected readonly reason = signal('');
  protected readonly saving = signal(false);
  protected readonly granting = signal(false);
  protected readonly reasonOk = computed(() => this.reason().trim().length >= 5);

  constructor() {
    this.list.load();
  }

  protected badge(plan: string): BadgeVariant {
    return PLAN_BADGE[plan] ?? 'neutral';
  }

  protected open(s: AdminWorkspaceSubscription): void {
    this.editing.set(s);
    this.editPlan.set(s.plan === 'pro' ? 'business' : s.plan);
    this.seats.set(s.max_members);
    this.storageGb.set(Math.round(s.storage_limit_bytes / GIB) || 5);
    this.until.set(s.expires_at ? s.expires_at.slice(0, 10) : '');
    this.reason.set('');
  }

  protected save(): void {
    const s = this.editing();
    if (!s) return;
    this.saving.set(true);
    const expires = this.until() ? new Date(this.until()).toISOString() : null;
    this.api
      .updateSubscription(s.workspace_id, this.editPlan(), this.seats(), this.storageGb() * GIB, expires, this.reason().trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.editing.set(null);
          this.toast.success('Subscription updated.');
          this.list.load();
        },
        error: (e) => {
          this.saving.set(false);
          this.toast.error(e?.error?.error?.message || 'Update failed.');
        },
      });
  }

  protected grant(): void {
    const s = this.editing();
    const credits = Math.floor(this.credits());
    if (!s || credits <= 0) return;
    this.granting.set(true);
    this.api
      .grantCredits(s.workspace_id, credits, this.reason().trim())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.granting.set(false);
          this.toast.success(`${credits.toLocaleString()} credits added.`);
        },
        error: (e) => {
          this.granting.set(false);
          this.toast.error(e?.error?.error?.message || 'Could not add credits.');
        },
      });
  }
}
