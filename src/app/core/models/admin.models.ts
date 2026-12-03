export interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  error?: { message?: string };
}

export interface Page<T> {
  items: T[];
  total: number;
}

export interface AdminSessionUser {
  id: string;
  email: string;
  display_name: string;
  role: string;
  mfa_enabled: boolean;
}

export interface AdminSessionInfo {
  token_hash_prefix: string;
  ip: string;
  user_agent: string;
  last_used_at: string;
  expires_at: string;
  created_at: string;
}

export interface DailyCount {
  day: string;
  count: number;
}

export interface PlatformAdmin {
  id: string;
  email: string;
  display_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface AdminStats {
  total_users: number;
  active_users: number;
  new_users_7d: number;
  dau?: number;
  wau?: number;
  mau?: number;
  total_workspaces: number;
  total_projects: number;
  total_issues: number;
  open_feedback: number;
  suspended_users?: number;
  range_days?: number;
  signups_14d: DailyCount[];
}

export interface AdminUser {
  id: string;
  email: string;
  display_name: string;
  position_title?: string;
  is_active: boolean;
  workspace_count: number;
  suspended_at?: string;
  suspended_reason?: string;
  created_at: string;
}

export interface AdminUserMembership {
  workspace_id: string;
  workspace_name: string;
  workspace_slug: string;
  role: string;
  joined_at: string;
}

export interface AdminUserDetail extends AdminUser {
  position_title: string;
  locale: string;
  timezone: string;
  last_workspace_id?: string;
  memberships: AdminUserMembership[];
  last_activity_at?: string;
  updated_at: string;
}

export interface AdminWorkspace {
  id: string;
  name: string;
  slug: string;
  owner_email: string;
  member_count: number;
  project_count: number;
  created_at: string;
}

export interface AdminWorkspaceDetail {
  id: string;
  name: string;
  slug: string;
  owner_email: string;
  owner_name: string;
  member_count: number;
  project_count: number;
  storage_bytes: number;
  plan_tier: string;
  max_members?: number;
  storage_limit_bytes?: number;
  plan_expires_at?: string;
  sso_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminWorkspaceSubscription {
  workspace_id: string;
  workspace_name: string;
  workspace_slug: string;
  owner_email: string;
  plan: AdminPlanId;
  member_count: number;
  max_members: number;
  storage_bytes: number;
  storage_limit_bytes: number;
  expires_at?: string;
  created_at: string;
}

export interface PlatformAnnouncement {
  id: string;
  title: string;
  content: string;
  type: 'maintenance' | 'announcement' | 'feature' | 'alert';
  is_published: boolean;
  published_at?: string;
  expires_at?: string;
  created_by?: string;
  author_name?: string;
  created_at: string;
  updated_at: string;
}

export interface SupportTicket {
  id: string;
  workspace_id: string;
  workspace_name: string;
  user_name: string;
  user_email: string;
  category: string;
  title: string;
  description: string;
  status: string;
  votes_count: number;
  assigned_admin_id?: string | null;
  assigned_admin_name?: string;
  priority: TicketPriority;
  sla_due_at: string;
  sla_state: 'pending' | 'met' | 'breached' | 'none';
  awaiting_staff: boolean;
  created_at: string;
}

export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface TicketReply {
  id: string;
  author_kind: 'staff' | 'customer';
  author_name: string;
  body: string;
  created_at: string;
}

export interface CannedResponse {
  id: string;
  title: string;
  body: string;
}

export interface SupportMetrics {
  awaiting: number;
  breached: number;
  median_first_response_hours: number | null;
}

export interface MoneyAmount {
  currency: string;
  amount: number;
}

export interface Revenue {
  mrr: { currency: string; plan: string; customers: number; monthly: number }[];
  paid_this_month: MoneyAmount[];
  paid_last_month: MoneyAmount[];
  pending_orders: MoneyAmount[];
  pending_count: number;
  new_paying_30d: number;
  expired_30d: number;
  expiring_soon: { workspace_id: string; workspace_name: string; plan: string; owner_email: string; expires_at: string }[];
}

export interface AdminTicketNote {
  id: string;
  feedback_id: string;
  admin_id: string;
  admin_email: string;
  admin_name: string;
  body: string;
  created_at: string;
}

export interface SupportTicketDetail extends SupportTicket {
  system_info?: Record<string, unknown>;
  notes: AdminTicketNote[];
  replies: TicketReply[];
}

export interface FeedbackCounts {
  open: number;
  under_review: number;
  active: number;
  done: number;
  total: number;
}

export interface FeedbackListResponse {
  items: SupportTicket[];
  total?: number;
  counts: FeedbackCounts;
  metrics: SupportMetrics | null;
}


export interface AdminAuditLog {
  id: string;
  admin_id: string;
  admin_email: string;
  admin_name: string;
  action: string;
  target_type: string;
  target_id: string;
  changes: Record<string, unknown>;
  ip: string;
  user_agent: string;
  created_at: string;
}

export type AdminPlanId = 'free' | 'team' | 'business' | 'enterprise' | 'pro';

/** A plan period or credit pack a workspace ordered; payment is confirmed here. */
export interface AdminBillingOrder {
  id: string;
  workspace_id: string;
  workspace_name: string;
  kind: 'plan' | 'credits';
  plan?: string;
  cycle?: 'monthly' | 'annual';
  seats?: number;
  credit_pack?: string;
  credits?: number;
  amount: number;
  currency: 'USD' | 'VND';
  status: 'pending' | 'paid' | 'cancelled';
  reference: string;
  created_at: string;
  paid_at?: string;
  cancelled_at?: string;
  note?: string;
}

export interface Growth {
  days: number;
  funnel: { key: string; count: number }[];
  cohorts: { week_start: string; size: number; retained: (number | null)[] }[];
  near_quota: { workspace_id: string; workspace_name: string; plan: string; resource: 'members' | 'storage'; used: number; limit: number }[];
  inactive_paid: { workspace_id: string; workspace_name: string; plan: string; last_active_at?: string }[];
  signup_spike: { last_24h: number; daily_avg_14d: number; is_spike: boolean };
}

export type IncidentStatus = 'open' | 'investigating' | 'resolved' | 'ignored';

/** One kind of server error and how often it happened. It never names a user or workspace. */
export interface Incident {
  id: string;
  method: string;
  route: string;
  status_code: number;
  kind: 'http_error' | 'panic';
  message: string;
  stack?: string;
  last_request_id: string;
  app_version: string;
  environment: string;
  occurrences: number;
  first_seen_at: string;
  last_seen_at: string;
  status: IncidentStatus;
  priority: TicketPriority;
  assigned_admin_id?: string | null;
  assigned_to?: string;
  resolved_at?: string | null;
}

export interface IncidentListResponse {
  items: Incident[];
  total: number;
  active: number;
}
