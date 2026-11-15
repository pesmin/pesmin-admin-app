import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { PlatformAnnouncement } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { AuthService } from '@core/services/auth.service';
import { pagedList } from '@core/paged-list';
import {
  BadgeComponent, ButtonComponent, ConfirmDialogComponent, DrawerComponent, EmptyStateComponent, ErrorBannerComponent,
  PageHeaderComponent, PagerComponent, SkeletonLoaderComponent, ToastService,
} from '@shared/index';

const TYPES = ['announcement', 'feature', 'maintenance', 'alert'] as const;

@Component({
  selector: 'app-admin-announcements',
  imports: [FormsModule, DatePipe, PageHeaderComponent, ErrorBannerComponent, BadgeComponent, ButtonComponent, DrawerComponent, ConfirmDialogComponent, EmptyStateComponent, PagerComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header title="Announcements">
      @if (canEdit()) { <app-button actions variant="primary" size="sm" (clicked)="openForm(null)">New</app-button> }
    </app-page-header>
    @if (list.error()) { <app-error-banner [message]="list.error()" (retried)="list.load()" /> }

    <section class="panel">
      @if (list.loading()) {
        <app-skeleton-loader variant="table-row" [count]="4" />
      } @else {
        <table>
          <thead><tr><th>Title</th><th>Type</th><th>Status</th><th>Expires</th><th></th></tr></thead>
          <tbody>
            @for (a of list.items(); track a.id) {
              <tr>
                <td class="strong">{{ a.title }}</td>
                <td>{{ a.type }}</td>
                <td><app-badge [variant]="a.is_published ? 'success' : 'neutral'">{{ a.is_published ? 'Published' : 'Draft' }}</app-badge></td>
                <td>{{ a.expires_at ? (a.expires_at | date: 'mediumDate') : '—' }}</td>
                <td class="num">
                  @if (canEdit()) {
                    <app-button variant="secondary" size="sm" (clicked)="openForm(a)">Edit</app-button>
                    <app-button variant="ghost" size="sm" (clicked)="deleting.set(a)">Delete</app-button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="5"><app-empty-state message="No announcements." /></td></tr>
            }
          </tbody>
        </table>
        <app-pager [hasPrev]="list.hasPrev()" [hasNext]="list.hasNext()" (prevClicked)="list.move(-1)" (nextClicked)="list.move(1)" />
      }
    </section>

    <app-drawer [isOpen]="formOpen()" [title]="editing() ? 'Edit announcement' : 'New announcement'" (closed)="formOpen.set(false)">
      <div class="stack">
        <div class="field"><label for="an-title">Title</label><input id="an-title" class="input" maxlength="120" [ngModel]="title()" (ngModelChange)="title.set($event)" /></div>
        <div class="field"><label for="an-body">Message</label><textarea id="an-body" class="textarea" rows="5" [ngModel]="content()" (ngModelChange)="content.set($event)"></textarea></div>
        <div class="field"><label for="an-type">Type</label>
          <select id="an-type" class="sel" [ngModel]="type()" (ngModelChange)="type.set($event)">@for (t of types; track t) { <option [value]="t">{{ t }}</option> }</select></div>
        <div class="field"><label for="an-exp">Expires</label><input id="an-exp" type="date" class="input" [ngModel]="expires()" (ngModelChange)="expires.set($event)" /></div>
        <label class="row"><input type="checkbox" [checked]="published()" (change)="published.set($any($event.target).checked)" /> Published</label>
        <div class="row">
          <app-button variant="secondary" (clicked)="formOpen.set(false)">Cancel</app-button>
          <app-button variant="primary" [loading]="busy()" [disabled]="!title().trim() || !content().trim()" (clicked)="save()">Save</app-button>
        </div>
      </div>
    </app-drawer>

    <app-confirm-dialog [isOpen]="!!deleting()" title="Delete announcement" [message]="deleting()?.title ?? ''" confirmText="Delete" [loading]="busy()" (confirmed)="remove()" (cancelled)="deleting.set(null)" />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAnnouncementsComponent {
  private readonly api = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly types = TYPES;
  protected readonly list = pagedList<PlatformAnnouncement>((limit, offset) => this.api.announcements(limit, offset));
  protected readonly canEdit = computed(() => ['owner', 'support'].includes(this.auth.user()?.role ?? ''));

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<PlatformAnnouncement | null>(null);
  protected readonly deleting = signal<PlatformAnnouncement | null>(null);
  protected readonly busy = signal(false);
  protected readonly title = signal('');
  protected readonly content = signal('');
  protected readonly type = signal<string>('announcement');
  protected readonly expires = signal('');
  protected readonly published = signal(false);

  constructor() {
    this.list.load();
  }

  protected openForm(a: PlatformAnnouncement | null): void {
    this.editing.set(a);
    this.title.set(a?.title ?? '');
    this.content.set(a?.content ?? '');
    this.type.set(a?.type ?? 'announcement');
    this.expires.set(a?.expires_at ? a.expires_at.slice(0, 10) : '');
    this.published.set(a?.is_published ?? false);
    this.formOpen.set(true);
  }

  protected save(): void {
    const a = this.editing();
    const expires = this.expires() ? new Date(this.expires()).toISOString() : null;
    const args = [this.title().trim(), this.content().trim(), this.type(), this.published(), expires] as const;
    this.busy.set(true);
    const call = a ? this.api.updateAnnouncement(a.id, ...args) : this.api.createAnnouncement(...args);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.busy.set(false); this.formOpen.set(false); this.list.load(); },
      error: (e) => { this.busy.set(false); this.toast.error(e?.error?.error?.message || 'Save failed.'); },
    });
  }

  protected remove(): void {
    const a = this.deleting();
    if (!a) return;
    this.busy.set(true);
    this.api.deleteAnnouncement(a.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => { this.busy.set(false); this.deleting.set(null); this.list.load(); },
      error: () => { this.busy.set(false); this.toast.error('Delete failed.'); },
    });
  }
}
