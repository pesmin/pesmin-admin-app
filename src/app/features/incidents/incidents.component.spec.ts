import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { IncidentsComponent } from './incidents.component';
import { AdminApiService } from '@core/services/admin-api.service';
import { AuthService } from '@core/services/auth.service';
import { ToastService } from '@shared/index';

const incident = {
  id: 'i1', method: 'POST', route: '/projects/{projectId}/pemi/backlog-draft', status_code: 502, kind: 'http_error',
  message: 'agent: HTTP 401', last_request_id: 'req-1', app_version: '1.0.0', environment: 'production', occurrences: 7,
  first_seen_at: '2026-01-01T00:00:00Z', last_seen_at: '2026-01-02T00:00:00Z', status: 'open', priority: 'normal',
};

describe('IncidentsComponent', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;

  function create(role: string) {
    api = {
      incidents: vi.fn().mockReturnValue(of({ items: [incident], total: 1, active: 1 })),
      incident: vi.fn().mockReturnValue(of(incident)),
      platformAdmins: vi.fn().mockReturnValue(of([{ id: 'a2', display_name: 'Sam' }])),
      setIncidentStatus: vi.fn().mockReturnValue(of(undefined)),
      setIncidentPriority: vi.fn().mockReturnValue(of(undefined)),
      assignIncident: vi.fn().mockReturnValue(of(undefined)),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: AdminApiService, useValue: api },
        { provide: AuthService, useValue: { user: signal({ id: 'a1', role }) } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });
    const f = TestBed.createComponent(IncidentsComponent);
    f.detectChanges();
    c = f.componentInstance;
  }

  beforeEach(() => TestBed.resetTestingModule());

  it('lists what still needs attention and counts it', () => {
    create('support');
    expect(api['incidents']).toHaveBeenCalledWith('active', 20, 0);
    expect(c.active()).toBe(1);
  });

  it('switches the filter and reloads from the first page', () => {
    create('support');
    c.filter.set('resolved');
    c.list.search();
    expect(api['incidents']).toHaveBeenLastCalledWith('resolved', 20, 0);
  });

  it('resolves an incident and refreshes the list', () => {
    create('support');
    c.open('i1');
    c.setStatus('resolved');
    expect(api['setIncidentStatus']).toHaveBeenCalledWith('i1', 'resolved');
    expect(c.detail().status).toBe('resolved');
    expect(api['incidents']).toHaveBeenCalledTimes(2);
  });

  it('assigns an incident to an admin by name', () => {
    create('owner');
    c.open('i1');
    c.assign('a2');
    expect(api['assignIncident']).toHaveBeenCalledWith('i1', 'a2');
    expect(c.detail().assigned_to).toBe('Sam');
  });

  it('is read-only for roles that cannot edit', () => {
    create('viewer');
    expect(c.canEdit()).toBe(false);
  });
});
