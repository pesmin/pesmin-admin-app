import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '@env/environment';
import {
  AdminAuditLog,
  AdminSessionInfo,
  AdminStats,
  AdminTicketNote,
  Incident,
  IncidentListResponse,
  IncidentStatus,
  AdminUser,
  AdminUserDetail,
  AdminWorkspace,
  AdminWorkspaceDetail,
  AdminWorkspaceSubscription,
  ApiEnvelope,
  AdminBillingOrder,
  CannedResponse,
  FeedbackListResponse,
  Growth,
  Revenue,
  TicketPriority,
  TicketReply,
  Page,
  PlatformAdmin,
  PlatformAnnouncement,
  SupportTicket,
  SupportTicketDetail,
} from '@core/models/admin.models';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  stats(days = 14): Observable<AdminStats> {
    const params = new HttpParams().set('days', days.toString());
    return this.http.get<ApiEnvelope<AdminStats>>(`${this.base}/stats`, { params }).pipe(map((r) => r.data as AdminStats));
  }

  users(
    q: string,
    limit: number,
    offset: number,
    status = 'all',
    joined = 'all',
    sort = 'created',
    dir = 'desc'
  ): Observable<Page<AdminUser>> {
    let params = this.page(q, limit, offset);
    if (status && status !== 'all') params = params.set('status', status);
    if (joined && joined !== 'all') params = params.set('joined', joined);
    if (sort) params = params.set('sort', sort);
    if (dir) params = params.set('dir', dir);
    return this.http
      .get<ApiEnvelope<Page<AdminUser>>>(`${this.base}/users`, { params })
      .pipe(map((r) => r.data ?? { items: [], total: 0 }));
  }

  userDetail(id: string): Observable<AdminUserDetail> {
    return this.http
      .get<ApiEnvelope<AdminUserDetail>>(`${this.base}/users/${id}`)
      .pipe(map((r) => r.data as AdminUserDetail));
  }

  suspendUser(id: string, reason: string): Observable<void> {
    return this.http
      .post<ApiEnvelope<void>>(`${this.base}/users/${id}/suspend`, { reason })
      .pipe(map(() => undefined));
  }

  unsuspendUser(id: string, reason: string): Observable<void> {
    return this.http
      .post<ApiEnvelope<void>>(`${this.base}/users/${id}/unsuspend`, { reason })
      .pipe(map(() => undefined));
  }

  workspaces(q: string, limit: number, offset: number): Observable<Page<AdminWorkspace>> {
    return this.http
      .get<ApiEnvelope<Page<AdminWorkspace>>>(`${this.base}/workspaces`, { params: this.page(q, limit, offset) })
      .pipe(map((r) => r.data ?? { items: [], total: 0 }));
  }

  workspaceDetail(id: string): Observable<AdminWorkspaceDetail> {
    return this.http
      .get<ApiEnvelope<AdminWorkspaceDetail>>(`${this.base}/workspaces/${id}`)
      .pipe(map((r) => r.data as AdminWorkspaceDetail));
  }

  feedback(
    status: string,
    category: string,
    assigned: string,
    queue: string,
    q: string,
    limit = 20,
    offset = 0
  ): Observable<FeedbackListResponse> {
    let params = this.page(q, limit, offset);
    if (status && status !== 'all') params = params.set('status', status);
    if (category && category !== 'all') params = params.set('category', category);
    if (assigned && assigned !== 'all') params = params.set('assigned', assigned);
    if (queue && queue !== 'all') params = params.set('queue', queue);
    return this.http
      .get<ApiEnvelope<FeedbackListResponse>>(`${this.base}/feedback`, { params })
      .pipe(
        map(
          (r) =>
            r.data ?? {
              items: [],
              total: 0,
              counts: { open: 0, under_review: 0, active: 0, done: 0, total: 0 },
              metrics: null,
            }
        )
      );
  }

  feedbackDetail(id: string): Observable<SupportTicketDetail> {
    return this.http
      .get<ApiEnvelope<SupportTicketDetail>>(`${this.base}/feedback/${id}`)
      .pipe(map((r) => r.data as SupportTicketDetail));
  }

  addFeedbackNote(id: string, body: string): Observable<AdminTicketNote> {
    return this.http
      .post<ApiEnvelope<AdminTicketNote>>(`${this.base}/feedback/${id}/notes`, { body })
      .pipe(map((r) => r.data as AdminTicketNote));
  }

  assignFeedback(id: string, assignedAdminId: string | null): Observable<{ assigned_admin_id: string | null }> {
    return this.http
      .patch<ApiEnvelope<{ assigned_admin_id: string | null }>>(`${this.base}/feedback/${id}/assign`, {
        assigned_admin_id: assignedAdminId,
      })
      .pipe(map((r) => r.data as { assigned_admin_id: string | null }));
  }

  replyToTicket(id: string, body: string): Observable<TicketReply> {
    return this.http
      .post<ApiEnvelope<TicketReply>>(`${this.base}/feedback/${id}/replies`, { body })
      .pipe(map((r) => r.data as TicketReply));
  }

  setTicketPriority(id: string, priority: TicketPriority): Observable<void> {
    return this.http.patch<ApiEnvelope<void>>(`${this.base}/feedback/${id}/priority`, { priority }).pipe(map(() => undefined));
  }

  cannedResponses(): Observable<CannedResponse[]> {
    return this.http.get<ApiEnvelope<CannedResponse[]>>(`${this.base}/canned-responses`).pipe(map((r) => r.data ?? []));
  }

  createCannedResponse(title: string, body: string): Observable<CannedResponse> {
    return this.http
      .post<ApiEnvelope<CannedResponse>>(`${this.base}/canned-responses`, { title, body })
      .pipe(map((r) => r.data as CannedResponse));
  }

  deleteCannedResponse(id: string): Observable<void> {
    return this.http.delete<ApiEnvelope<void>>(`${this.base}/canned-responses/${id}`).pipe(map(() => undefined));
  }

  growth(days: number): Observable<Growth> {
    const params = new HttpParams().set('days', days.toString());
    return this.http.get<ApiEnvelope<Growth>>(`${this.base}/growth`, { params }).pipe(map((r) => r.data as Growth));
  }

  revenue(): Observable<Revenue> {
    return this.http.get<ApiEnvelope<Revenue>>(`${this.base}/revenue`).pipe(map((r) => r.data as Revenue));
  }

  platformAdmins(): Observable<PlatformAdmin[]> {
    return this.http
      .get<ApiEnvelope<PlatformAdmin[]>>(`${this.base}/admins`)
      .pipe(map((r) => r.data ?? []));
  }

  createAdmin(email: string, displayName: string, role: string, password: string): Observable<PlatformAdmin> {
    return this.http
      .post<ApiEnvelope<PlatformAdmin>>(`${this.base}/admins`, {
        email,
        display_name: displayName,
        role,
        password,
      })
      .pipe(map((r) => r.data as PlatformAdmin));
  }

  updateAdmin(id: string, displayName: string, role: string, isActive: boolean | undefined, reason: string): Observable<PlatformAdmin> {
    return this.http
      .patch<ApiEnvelope<PlatformAdmin>>(`${this.base}/admins/${id}`, {
        display_name: displayName,
        role,
        is_active: isActive,
        reason,
      })
      .pipe(map((r) => r.data as PlatformAdmin));
  }

  resetAdminPassword(id: string, newPassword: string, reason: string): Observable<void> {
    return this.http
      .post<ApiEnvelope<void>>(`${this.base}/admins/${id}/reset-password`, { new_password: newPassword, reason })
      .pipe(map(() => undefined));
  }

  resetAdminMfa(id: string, reason: string): Observable<void> {
    return this.http.post<ApiEnvelope<void>>(`${this.base}/admins/${id}/reset-mfa`, { reason }).pipe(map(() => undefined));
  }

  mfaSetup(): Observable<{ secret: string; uri: string }> {
    return this.http
      .post<ApiEnvelope<{ secret: string; uri: string }>>(`${this.base}/me/mfa/setup`, {})
      .pipe(map((r) => r.data as { secret: string; uri: string }));
  }

  mfaEnable(code: string): Observable<void> {
    return this.http.post<ApiEnvelope<void>>(`${this.base}/me/mfa/enable`, { code }).pipe(map(() => undefined));
  }

  changeOwnPassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http
      .post<ApiEnvelope<void>>(`${this.base}/me/password`, {
        current_password: currentPassword,
        new_password: newPassword,
      })
      .pipe(map(() => undefined));
  }

  activeSessions(): Observable<AdminSessionInfo[]> {
    return this.http
      .get<ApiEnvelope<AdminSessionInfo[]>>(`${this.base}/me/sessions`)
      .pipe(map((r) => r.data ?? []));
  }

  revokeSession(prefix: string): Observable<void> {
    return this.http
      .delete<ApiEnvelope<void>>(`${this.base}/me/sessions/${prefix}`)
      .pipe(map(() => undefined));
  }

  updateFeedbackStatus(id: string, status: string): Observable<void> {
    return this.http.patch(`${this.base}/feedback/${id}/status`, { status }).pipe(map(() => undefined));
  }

  incidents(status: string, limit = 20, offset = 0): Observable<IncidentListResponse> {
    const params = new HttpParams().set('status', status).set('limit', limit).set('offset', offset);
    return this.http
      .get<ApiEnvelope<IncidentListResponse>>(`${this.base}/incidents`, { params })
      .pipe(map((r) => r.data ?? { items: [], total: 0, active: 0 }));
  }

  incident(id: string): Observable<Incident> {
    return this.http.get<ApiEnvelope<Incident>>(`${this.base}/incidents/${id}`).pipe(map((r) => r.data as Incident));
  }

  setIncidentStatus(id: string, status: IncidentStatus): Observable<void> {
    return this.http.patch(`${this.base}/incidents/${id}/status`, { status }).pipe(map(() => undefined));
  }

  setIncidentPriority(id: string, priority: TicketPriority): Observable<void> {
    return this.http.patch(`${this.base}/incidents/${id}/priority`, { priority }).pipe(map(() => undefined));
  }

  assignIncident(id: string, assignedAdminId: string | null): Observable<void> {
    return this.http
      .patch(`${this.base}/incidents/${id}/assign`, { assigned_admin_id: assignedAdminId })
      .pipe(map(() => undefined));
  }

  auditLogs(
    actor: string,
    action: string,
    targetType: string,
    limit: number,
    offset: number,
    from?: string,
    to?: string
  ): Observable<Page<AdminAuditLog>> {
    let params = this.page(actor, limit, offset);
    if (action && action !== 'all') params = params.set('action', action);
    if (targetType && targetType !== 'all') params = params.set('target_type', targetType);
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http
      .get<ApiEnvelope<Page<AdminAuditLog>>>(`${this.base}/audit`, { params })
      .pipe(map((r) => r.data ?? { items: [], total: 0 }));
  }

  downloadAuditCsv(actor: string, action: string, targetType: string, from?: string, to?: string): Observable<Blob> {
    let params = new HttpParams();
    if (actor.trim()) params = params.set('actor', actor.trim());
    if (action && action !== 'all') params = params.set('action', action);
    if (targetType && targetType !== 'all') params = params.set('target_type', targetType);
    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    return this.http.get(`${this.base}/audit/export.csv`, { params, responseType: 'blob' });
  }

  subscriptions(q = '', plan = 'all', limit = 25, offset = 0): Observable<Page<AdminWorkspaceSubscription>> {
    let params = this.page(q, limit, offset);
    if (plan && plan !== 'all') params = params.set('plan', plan);
    return this.http
      .get<ApiEnvelope<Page<AdminWorkspaceSubscription>>>(`${this.base}/subscriptions`, { params })
      .pipe(map((r) => r.data ?? { items: [], total: 0 }));
  }

  updateSubscription(
    id: string,
    plan: string,
    maxMembers: number,
    storageLimitBytes: number,
    expiresAt: string | null | undefined,
    reason: string,
  ): Observable<void> {
    return this.http
      .patch<ApiEnvelope<void>>(`${this.base}/subscriptions/${id}`, {
        reason,
        plan,
        max_members: maxMembers,
        storage_limit_bytes: storageLimitBytes,
        expires_at: expiresAt || null,
      })
      .pipe(map(() => undefined));
  }

  billingOrders(status = 'pending', limit = 25, offset = 0): Observable<Page<AdminBillingOrder>> {
    let params = new HttpParams().set('limit', limit).set('offset', offset);
    if (status && status !== 'all') params = params.set('status', status);
    return this.http
      .get<ApiEnvelope<Page<AdminBillingOrder>>>(`${this.base}/billing/orders`, { params })
      .pipe(map((r) => r.data ?? { items: [], total: 0 }));
  }

  markOrderPaid(id: string, note: string): Observable<AdminBillingOrder> {
    return this.http
      .post<ApiEnvelope<AdminBillingOrder>>(`${this.base}/billing/orders/${id}/mark-paid`, { note })
      .pipe(map((r) => r.data as AdminBillingOrder));
  }

  cancelOrder(id: string, reason: string): Observable<void> {
    return this.http.post<ApiEnvelope<void>>(`${this.base}/billing/orders/${id}/cancel`, { reason }).pipe(map(() => undefined));
  }

  grantCredits(workspaceId: string, credits: number, reason: string): Observable<void> {
    return this.http.post<ApiEnvelope<void>>(`${this.base}/workspaces/${workspaceId}/credits`, { credits, reason }).pipe(map(() => undefined));
  }

  announcements(limit = 25, offset = 0): Observable<Page<PlatformAnnouncement>> {
    const params = new HttpParams().set('limit', limit).set('offset', offset);
    return this.http
      .get<ApiEnvelope<Page<PlatformAnnouncement>>>(`${this.base}/announcements`, { params })
      .pipe(map((r) => r.data ?? { items: [], total: 0 }));
  }

  createAnnouncement(
    title: string,
    content: string,
    type: string,
    isPublished: boolean,
    expiresAt?: string | null,
  ): Observable<PlatformAnnouncement> {
    return this.http
      .post<ApiEnvelope<PlatformAnnouncement>>(`${this.base}/announcements`, {
        title,
        content,
        type,
        is_published: isPublished,
        expires_at: expiresAt || null,
      })
      .pipe(map((r) => r.data as PlatformAnnouncement));
  }

  updateAnnouncement(
    id: string,
    title: string,
    content: string,
    type: string,
    isPublished: boolean,
    expiresAt?: string | null,
  ): Observable<PlatformAnnouncement> {
    return this.http
      .patch<ApiEnvelope<PlatformAnnouncement>>(`${this.base}/announcements/${id}`, {
        title,
        content,
        type,
        is_published: isPublished,
        expires_at: expiresAt || null,
      })
      .pipe(map((r) => r.data as PlatformAnnouncement));
  }

  deleteAnnouncement(id: string): Observable<void> {
    return this.http
      .delete<ApiEnvelope<void>>(`${this.base}/announcements/${id}`)
      .pipe(map(() => undefined));
  }

  private page(q: string, limit: number, offset: number): HttpParams {
    return new HttpParams().set('q', q.trim()).set('limit', limit).set('offset', offset);
  }
}

