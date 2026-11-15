import { Injectable, NgZone, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { ToastService } from '@shared/index';

@Injectable({ providedIn: 'root' })
export class IdleTimeoutService {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly zone = inject(NgZone);

  readonly isWarning = signal(false);

  private warnTimer: ReturnType<typeof setTimeout> | null = null;
  private logoutTimer: ReturnType<typeof setTimeout> | null = null;
  private listeners: (() => void)[] = [];

  // Default: 25 mins warning, 30 mins logout
  private warnMs = 25 * 60 * 1000;
  private logoutMs = 30 * 60 * 1000;

  start(warnMs = 25 * 60 * 1000, logoutMs = 30 * 60 * 1000): void {
    this.warnMs = warnMs;
    this.logoutMs = logoutMs;
    this.stop();

    if (typeof window === 'undefined') return;

    this.zone.runOutsideAngular(() => {
      const handleActivity = () => {
        if (this.isWarning()) {
          this.zone.run(() => {
            this.isWarning.set(false);
            this.toast.info('Session activity refreshed.');
          });
        }
        this.resetTimers();
      };

      const events = ['mousemove', 'keydown', 'click', 'scroll'];
      for (const ev of events) {
        window.addEventListener(ev, handleActivity, { passive: true });
        this.listeners.push(() => window.removeEventListener(ev, handleActivity));
      }
    });

    this.resetTimers();
  }

  stop(): void {
    if (this.warnTimer) clearTimeout(this.warnTimer);
    if (this.logoutTimer) clearTimeout(this.logoutTimer);
    this.warnTimer = null;
    this.logoutTimer = null;
    this.isWarning.set(false);

    for (const remove of this.listeners) {
      remove();
    }
    this.listeners = [];
  }

  private resetTimers(): void {
    if (this.warnTimer) clearTimeout(this.warnTimer);
    if (this.logoutTimer) clearTimeout(this.logoutTimer);

    this.warnTimer = setTimeout(() => {
      this.zone.run(() => {
        this.isWarning.set(true);
        this.toast.error('Staff session will expire in 5 minutes due to inactivity. Move mouse to stay logged in.');
      });
    }, this.warnMs);

    this.logoutTimer = setTimeout(() => {
      this.zone.run(() => {
        this.stop();
        this.auth.logout().subscribe(() => {
          void this.router.navigate(['/login']);
          this.toast.error('Session timed out due to 30 minutes of inactivity.');
        });
      });
    }, this.logoutMs);
  }
}
