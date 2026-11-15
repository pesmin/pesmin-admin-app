import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SupportTicketsComponent } from './support-tickets.component';
import { AdminApiService } from '@core/services/admin-api.service';
import { AuthService } from '@core/services/auth.service';
import { ToastService } from '@shared/index';

const ticket = { id: 't1', title: 'Broken', description: 'desc', status: 'open', priority: 'normal', sla_state: 'breached', sla_due_at: '2026-01-01T00:00:00Z', awaiting_staff: true, notes: [], replies: [], category: 'bug', created_at: '2026-01-01T00:00:00Z' };

describe('SupportTicketsComponent', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let c: any;

  beforeEach(() => {
    api = {
      feedback: vi.fn().mockReturnValue(of({ items: [ticket], total: 1, counts: { total: 1 }, metrics: { awaiting: 1, breached: 1, median_first_response_hours: 2.5 } })),
      platformAdmins: vi.fn().mockReturnValue(of([])),
      cannedResponses: vi.fn().mockReturnValue(of([{ id: 'c1', title: 'Hi', body: 'Hello there' }])),
      feedbackDetail: vi.fn().mockReturnValue(of(ticket)),
      replyToTicket: vi.fn().mockReturnValue(of({ id: 'r1', author_kind: 'staff', author_name: 'Sam', body: 'On it', created_at: '2026-01-02T00:00:00Z' })),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: AdminApiService, useValue: api },
        { provide: AuthService, useValue: { user: signal({ id: 'a1', role: 'support' }) } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });
    const f = TestBed.createComponent(SupportTicketsComponent);
    f.detectChanges();
    c = f.componentInstance;
  });

  it('loads the queue with SLA metrics', () => {
    expect(api['feedback']).toHaveBeenCalledWith('all', 'all', 'all', 'all', '', 20, 0);
    expect(c.metrics().breached).toBe(1);
  });

  it('filters the queue to tickets that need a reply', () => {
    c.queue.set('awaiting');
    c.list.search();
    expect(api['feedback']).toHaveBeenLastCalledWith('all', 'all', 'all', 'awaiting', '', 20, 0);
  });

  it('sends a reply into the ticket and marks it answered', () => {
    c.open('t1');
    c.reply.set('On it');
    c.sendReply();
    expect(api['replyToTicket']).toHaveBeenCalledWith('t1', 'On it');
    expect(c.detail().replies.length).toBe(1);
    expect(c.detail().awaiting_staff).toBe(false);
    expect(c.reply()).toBe('');
  });

  it('fills the composer from a template', () => {
    c.useTemplate('c1');
    expect(c.reply()).toBe('Hello there');
  });
});
