import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  template: `
    <header class="head">
      <h1>{{ title() }}</h1>
      <div class="actions"><ng-content select="[actions]" /></div>
    </header>
  `,
  styles: `
    :host { display: block; }
    .head { display: flex; align-items: center; justify-content: space-between; min-height: 32px; margin-bottom: 14px; }
    h1 { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
    .actions { display: flex; gap: 8px; align-items: center; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
}
