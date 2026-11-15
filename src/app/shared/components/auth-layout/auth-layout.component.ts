import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Sign-in frame: form on the left, brand artwork on Ink on the right (same composition as the Pesmin app). */
@Component({
  selector: 'app-auth-layout',
  template: `
    <main class="auth">
      <section class="panel-form">
        <div class="content">
          <img class="wordmark" src="/brand/logos/pesmin-wordmark-light.svg" alt="Pesmin" />
          <h1>{{ title() }}</h1>
          <ng-content />
        </div>
      </section>
      <aside class="art" aria-hidden="true">
        <img src="/brand/materials/luminous-fin.svg" alt="" />
        <p>Run the platform.<br />Never touch customer data.</p>
      </aside>
    </main>
  `,
  styles: `
    :host { display: block; }
    .auth { display: grid; grid-template-columns: minmax(380px, 0.9fr) minmax(0, 1.1fr); min-height: 100svh; background: #fff; }
    .panel-form { display: flex; flex-direction: column; justify-content: space-between; padding: 40px clamp(24px, 6vw, 72px) 28px; }
    .content { width: min(100%, 380px); margin: auto; display: flex; flex-direction: column; gap: 14px; }
    .wordmark { width: 112px; height: auto; margin-bottom: 28px; }
    h1 { margin: 0 0 6px; font-size: 28px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.15; }
    .foot { margin: 0; font-size: 12px; color: var(--color-text-muted); }
    .art { position: relative; display: flex; align-items: flex-end; padding: clamp(32px, 5vw, 72px); background: var(--color-brand-ink); overflow: hidden; }
    .art img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .art p { position: relative; margin: 0; color: #fff; font-size: clamp(28px, 3.4vw, 46px); font-weight: 800; letter-spacing: -0.035em; line-height: 1.08; text-shadow: 0 8px 28px rgba(0, 0, 0, 0.3); }
    @media (max-width: 860px) { .auth { grid-template-columns: 1fr; } .art { display: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayoutComponent {
  readonly title = input.required<string>();
}
