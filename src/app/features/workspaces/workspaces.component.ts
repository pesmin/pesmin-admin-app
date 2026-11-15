import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminWorkspace } from '@core/models/admin.models';
import { AdminApiService } from '@core/services/admin-api.service';
import { pagedList } from '@core/paged-list';
import { EmptyStateComponent, ErrorBannerComponent, PageHeaderComponent, PagerComponent, SkeletonLoaderComponent, TableToolbarComponent } from '@shared/index';

@Component({
  selector: 'app-admin-workspaces',
  imports: [FormsModule, DatePipe, RouterLink, PageHeaderComponent, ErrorBannerComponent, TableToolbarComponent, EmptyStateComponent, PagerComponent, SkeletonLoaderComponent],
  template: `
    <app-page-header title="Workspaces" />
    @if (list.error()) { <app-error-banner [message]="list.error()" (retried)="list.load()" /> }
    <section class="panel">
      <app-table-toolbar placeholder="Search name or slug" [searchQuery]="query()" (searchQueryChange)="query.set($event)" (searchSubmitted)="list.search()" [count]="list.range()" />
      @if (list.loading()) {
        <app-skeleton-loader variant="table-row" [count]="6" />
      } @else {
        <div class="scroll">
          <table>
            <thead><tr><th>Workspace</th><th>Owner</th><th class="num">Members</th><th class="num">Projects</th><th>Created</th></tr></thead>
            <tbody>
              @for (w of list.items(); track w.id) {
                <tr>
                  <td><a class="strong" [routerLink]="['/workspaces', w.id]">{{ w.name }}</a><div class="mono">{{ w.slug }}</div></td>
                  <td class="mono">{{ w.owner_email || '—' }}</td>
                  <td class="num">{{ w.member_count }}</td>
                  <td class="num">{{ w.project_count }}</td>
                  <td>{{ w.created_at | date: 'mediumDate' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5"><app-empty-state message="No workspaces." /></td></tr>
              }
            </tbody>
          </table>
        </div>
        <app-pager [hasPrev]="list.hasPrev()" [hasNext]="list.hasNext()" (prevClicked)="list.move(-1)" (nextClicked)="list.move(1)" />
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminWorkspacesComponent {
  private readonly api = inject(AdminApiService);
  protected readonly query = signal('');
  protected readonly list = pagedList<AdminWorkspace>((limit, offset) => this.api.workspaces(this.query(), limit, offset));

  constructor() {
    this.list.load();
  }
}
