import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../ui/icon/icon.component';
import { IconName } from '../../ui/icon/icons.registry';

@Component({
  selector: 'app-stat-card',
  imports: [RouterLink, NgTemplateOutlet, IconComponent],
  template: `
    @if (link()) {
      <a class="card link" [routerLink]="link()"><ng-container *ngTemplateOutlet="body" /></a>
    } @else {
      <div class="card"><ng-container *ngTemplateOutlet="body" /></div>
    }
    <ng-template #body>
      @if (icon()) { <span class="ico" [attr.data-tone]="tone()"><app-icon [name]="icon()!" size="sm" /></span> }
      <span class="text">
        <span class="label">{{ label() }}</span>
        <span class="value">{{ value() }}</span>
      </span>
    </ng-template>
  `,
  styles: `
    :host { display: block; }
    .card { display: flex; align-items: center; gap: 14px; padding: 16px; height: 100%; background: #fff; border: 1px solid var(--color-border-subtle); border-radius: 8px; color: inherit; text-decoration: none; box-shadow: 0 1px 2px rgba(20, 36, 43, 0.04); transition: border-color 120ms, box-shadow 120ms; }
    .link:hover { border-color: var(--color-teal-300); box-shadow: 0 2px 8px rgba(20, 36, 43, 0.08); }
    .ico { display: grid; place-items: center; width: 36px; height: 36px; flex: none; border-radius: 8px; color: var(--color-teal-600); background: var(--color-teal-50); }
    .ico[data-tone='warn'] { color: var(--color-brand-warning); background: #FEF6E7; }
    .ico[data-tone='danger'] { color: var(--color-brand-danger); background: #FEF3F2; }
    .text { display: flex; flex-direction: column; min-width: 0; }
    .label { font-size: 12px; color: var(--color-text-muted); }
    .value { font-size: 22px; font-weight: 600; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly link = input<string | undefined>(undefined);
  readonly icon = input<IconName | undefined>(undefined);
  readonly tone = input<'brand' | 'warn' | 'danger'>('brand');
}
