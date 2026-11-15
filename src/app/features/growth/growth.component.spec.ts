import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AdminGrowthComponent, share } from './growth.component';
import { AdminApiService } from '@core/services/admin-api.service';

const growth = {
  days: 30,
  funnel: [{ key: 'signed_up', count: 10 }, { key: 'created_workspace', count: 5 }],
  cohorts: [{ week_start: '2026-10-05', size: 4, retained: [2, null, null, null] }],
  near_quota: [{ workspace_id: 'w1', workspace_name: 'Acme', plan: 'free', resource: 'members', used: 9, limit: 10 }],
  inactive_paid: [],
  signup_spike: { last_24h: 40, daily_avg_14d: 3, is_spike: true },
};

describe('AdminGrowthComponent', () => {
  it('renders funnel, retention and alerts from the API', () => {
    const api = { growth: vi.fn().mockReturnValue(of(growth)) };
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: AdminApiService, useValue: api }] });
    const f = TestBed.createComponent(AdminGrowthComponent);
    f.detectChanges();
    const text = (f.nativeElement as HTMLElement).textContent ?? '';
    expect(api.growth).toHaveBeenCalledWith(30);
    expect(text).toContain('Created a workspace');
    expect(text).toContain('50%');
    expect(text).toContain('Sign-up spike');
    expect(text).toContain('Acme');
    expect(text).toContain('9 / 10');
  });

  it('share is safe for empty or unfinished cohorts', () => {
    expect(share(null, 4)).toBe(0);
    expect(share(2, 0)).toBe(0);
    expect(share(1, 4)).toBe(0.25);
  });
});
