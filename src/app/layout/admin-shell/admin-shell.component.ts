import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { IdleTimeoutService } from '@core/services/idle-timeout.service';
import { AvatarComponent, IconComponent, IconName, ToastComponent } from '@shared/index';
import { MfaSetupComponent } from './mfa-setup.component';
import { SecurityDrawerComponent } from './security-drawer.component';

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
  exact?: boolean;
}

const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: 'Platform',
    items: [
      { path: '/', label: 'Overview', icon: 'layout-dashboard', exact: true },
      { path: '/growth', label: 'Growth', icon: 'zap' },
      { path: '/announcements', label: 'Announcements', icon: 'bell' },
    ],
  },
  {
    title: 'Customers',
    items: [
      { path: '/workspaces', label: 'Workspaces', icon: 'building' },
      { path: '/users', label: 'Users', icon: 'users' },
      { path: '/support-tickets', label: 'Support', icon: 'ticket' },
      { path: '/incidents', label: 'Incidents', icon: 'alert-triangle' },
    ],
  },
  {
    title: 'Revenue',
    items: [
      { path: '/revenue', label: 'Revenue', icon: 'activity' },
      { path: '/subscriptions', label: 'Subscriptions', icon: 'layers' },
      { path: '/billing-orders', label: 'Orders', icon: 'file-text' },
    ],
  },
  {
    title: 'Governance',
    items: [
      { path: '/audit', label: 'Audit log', icon: 'file' },
      { path: '/admins', label: 'Staff', icon: 'shield' },
    ],
  },
];

@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AvatarComponent, IconComponent, ToastComponent, MfaSetupComponent, SecurityDrawerComponent],
  template: `
    @if (needsMfa()) {
      <app-mfa-setup (done)="mfaDone()" (skipped)="mfaSkipped.set(true)" />
    } @else {
      <div class="shell">
        <aside class="side">
          <img class="brand" src="/brand/logos/pesmin-wordmark-dark.svg" alt="Pesmin" />
          <nav aria-label="Main">
            @for (group of nav; track group.title) {
              <div class="group">
                <span class="group-title">{{ group.title }}</span>
                @for (item of group.items; track item.path) {
                  <a [routerLink]="item.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: !!item.exact }">
                    <app-icon [name]="item.icon" size="sm" />{{ item.label }}
                  </a>
                }
              </div>
            }
          </nav>
          <div class="account">
            <div class="who">
              <app-avatar [name]="user()?.display_name || 'Admin'" size="sm" />
              <div class="who-text" [title]="user()?.email">
                <span class="name">{{ user()?.display_name }}</span>
                <span class="role">{{ user()?.role }}</span>
              </div>
            </div>
            <div class="actions">
              <button type="button" (click)="security.set(true)"><app-icon name="lock" size="xs" />Security</button>
              <button type="button" (click)="signOut()"><app-icon name="log-out" size="xs" />Sign out</button>
            </div>
          </div>
        </aside>
        <main class="content"><router-outlet /></main>
      </div>
      <app-security-drawer [isOpen]="security()" (closed)="security.set(false)" />
    }
    <app-toast />
  `,
  styles: `
    .shell { display: grid; grid-template-columns: 232px 1fr; min-height: 100vh; }
    .side { position: sticky; top: 0; height: 100vh; display: flex; flex-direction: column; background: var(--color-brand-ink); color: #B7C4C9; padding: 18px 12px 12px; overflow-y: auto; }
    .brand { width: 104px; height: auto; margin: 2px 8px 22px; }
    nav { flex: 1; display: flex; flex-direction: column; gap: 18px; }
    .group { display: flex; flex-direction: column; gap: 2px; }
    .group-title { padding: 0 10px 6px; font-size: 10.5px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #6F838A; }
    nav a { position: relative; display: flex; align-items: center; gap: 10px; padding: 7px 10px; border-radius: 6px; color: inherit; text-decoration: none; font-size: 13px; transition: background 120ms, color 120ms; }
    nav a:hover { background: rgba(255, 255, 255, 0.06); color: #fff; }
    nav a.active { background: rgba(85, 184, 172, 0.16); color: #fff; font-weight: 500; }
    nav a.active::before { content: ''; position: absolute; left: -12px; top: 7px; bottom: 7px; width: 3px; border-radius: 0 3px 3px 0; background: var(--color-brand-aqua); }
    nav a.active app-icon { color: var(--color-brand-aqua); }
    .account { margin-top: 16px; padding-top: 12px; border-top: 1px solid rgba(255, 255, 255, 0.1); display: flex; flex-direction: column; gap: 8px; }
    .who { display: flex; align-items: center; gap: 10px; padding: 0 6px; min-width: 0; }
    .who-text { display: flex; flex-direction: column; min-width: 0; line-height: 1.25; }
    .name { color: #fff; font-size: 12.5px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .role { font-size: 11px; color: #8FA0A8; text-transform: capitalize; }
    .actions { display: flex; gap: 4px; }
    .actions button { flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px; padding: 6px 0; border-radius: 6px; font-size: 12px; color: inherit; background: rgba(255, 255, 255, 0.05); }
    .actions button:hover { background: rgba(255, 255, 255, 0.12); color: #fff; }
    .content { padding: 28px 36px 48px; min-width: 0; max-width: 1360px; width: 100%; }
    @media (max-width: 760px) { .shell { grid-template-columns: 1fr; } .side { position: static; height: auto; } .content { padding: 20px 16px; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminShellComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly idle = inject(IdleTimeoutService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly nav = NAV;
  protected readonly user = this.auth.user;
  protected readonly security = signal(false);
  protected readonly mfaSkipped = signal(false);

  constructor() {
    this.idle.start();
    this.destroyRef.onDestroy(() => this.idle.stop());
  }

  protected needsMfa(): boolean {
    const u = this.user();
    return !!u && !u.mfa_enabled && !this.mfaSkipped();
  }

  protected mfaDone(): void {
    this.auth.refresh().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  protected signOut(): void {
    this.auth
      .logout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => void this.router.navigate(['/login']));
  }
}
