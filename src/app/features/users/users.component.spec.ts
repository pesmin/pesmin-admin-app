import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminUsersComponent } from './users.component';
import { AdminApiService } from '@core/services/admin-api.service';
import { ToastService } from '@shared/index';

describe('AdminUsersComponent', () => {
  const user = { id: 'u1', email: 'a@b.co', display_name: 'John', is_active: true, workspace_count: 1, created_at: '2026-10-22T08:00:00Z' };
  let api: Record<string, ReturnType<typeof vi.fn>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;

  beforeEach(() => {
    api = {
      users: vi.fn().mockReturnValue(of({ items: [user], total: 1 })),
      suspendUser: vi.fn().mockReturnValue(of(undefined)),
      unsuspendUser: vi.fn().mockReturnValue(of(undefined)),
      userDetail: vi.fn().mockReturnValue(of({ ...user, memberships: [] })),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AdminApiService, useValue: api }, { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } }],
    });
    const f = TestBed.createComponent(AdminUsersComponent);
    f.detectChanges();
    c = f.componentInstance;
  });

  it('loads users on init', () => {
    expect(api['users']).toHaveBeenCalled();
    expect(c.list.items().length).toBe(1);
  });

  it('suspends with the reason that was entered', () => {
    c.action.set({ kind: 'suspend', user });
    c.run('Abuse of platform');
    expect(api['suspendUser']).toHaveBeenCalledWith('u1', 'Abuse of platform');
    expect(c.action()).toBeNull();
  });

  it('reactivates with a reason', () => {
    c.action.set({ kind: 'reactivate', user });
    c.run('Resolved with customer');
    expect(api['unsuspendUser']).toHaveBeenCalledWith('u1', 'Resolved with customer');
  });

  it('loads detail on open', () => {
    c.open('u1');
    expect(c.detail().id).toBe('u1');
  });
});
