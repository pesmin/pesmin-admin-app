import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IdleTimeoutService } from './idle-timeout.service';
import { AuthService } from './auth.service';
import { ToastService } from '@shared/index';

describe('IdleTimeoutService', () => {
  let service: IdleTimeoutService;
  let authMock: Partial<AuthService>;
  let routerMock: Partial<Router>;
  let toastMock: Partial<ToastService>;

  beforeEach(() => {
    vi.useFakeTimers();

    authMock = {
      logout: vi.fn().mockReturnValue(of(undefined)),
    };
    routerMock = {
      navigate: vi.fn().mockResolvedValue(true),
    };
    toastMock = {
      error: vi.fn(),
      info: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        IdleTimeoutService,
        { provide: AuthService, useValue: authMock },
        { provide: Router, useValue: routerMock },
        { provide: ToastService, useValue: toastMock },
      ],
    });

    service = TestBed.inject(IdleTimeoutService);
  });

  afterEach(() => {
    service.stop();
    vi.useRealTimers();
  });

  it('triggers warning after warnMs and logouts after logoutMs', () => {
    // 100ms warn, 200ms logout
    service.start(100, 200);
    expect(service.isWarning()).toBe(false);

    vi.advanceTimersByTime(110);
    expect(service.isWarning()).toBe(true);
    expect(toastMock.error).toHaveBeenCalled();

    vi.advanceTimersByTime(100);
    expect(authMock.logout).toHaveBeenCalled();
    expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('stops timers properly on stop()', () => {
    service.start(100, 200);
    service.stop();
    vi.advanceTimersByTime(250);
    expect(authMock.logout).not.toHaveBeenCalled();
    expect(service.isWarning()).toBe(false);
  });
});
