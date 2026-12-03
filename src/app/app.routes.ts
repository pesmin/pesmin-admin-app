import { Routes } from '@angular/router';
import { adminGuard, guestGuard } from '@core/guards/admin.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.component').then((m) => m.AdminLoginComponent),
    title: 'pesmin. admin | Sign in',
  },
  {
    path: '',
    canActivate: [adminGuard],
    loadComponent: () => import('./layout/admin-shell/admin-shell.component').then((m) => m.AdminShellComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.AdminDashboardComponent),
        title: 'pesmin. admin | Overview',
      },
      {
        path: 'users',
        loadComponent: () => import('./features/users').then((m) => m.AdminUsersComponent),
        title: 'pesmin. admin | Users',
      },
      {
        path: 'workspaces',
        loadComponent: () => import('./features/workspaces').then((m) => m.AdminWorkspacesComponent),
        title: 'pesmin. admin | Workspaces',
      },
      {
        path: 'workspaces/:id',
        loadComponent: () => import('./features/workspaces').then((m) => m.AdminWorkspaceDetailComponent),
        title: 'pesmin. admin | Workspace Health & Quota',
      },
      {
        path: 'growth',
        loadComponent: () => import('./features/growth').then((m) => m.AdminGrowthComponent),
        title: 'pesmin. admin | Growth',
      },
      {
        path: 'revenue',
        loadComponent: () => import('./features/revenue').then((m) => m.AdminRevenueComponent),
        title: 'pesmin. admin | Revenue',
      },
      {
        path: 'subscriptions',
        loadComponent: () => import('./features/subscriptions').then((m) => m.AdminSubscriptionsComponent),
        title: 'pesmin. admin | Subscriptions',
      },
      {
        path: 'billing-orders',
        loadComponent: () => import('./features/billing-orders').then((m) => m.AdminBillingOrdersComponent),
        title: 'pesmin. admin | Orders',
      },
      {
        path: 'announcements',
        loadComponent: () => import('./features/announcements').then((m) => m.AdminAnnouncementsComponent),
        title: 'pesmin. admin | Announcements',
      },
      {
        path: 'support-tickets',
        loadComponent: () => import('./features/support-tickets').then((m) => m.SupportTicketsComponent),
        title: 'pesmin. admin | Support tickets',
      },
      {
        path: 'incidents',
        loadComponent: () => import('./features/incidents').then((m) => m.IncidentsComponent),
        title: 'pesmin. admin | Incidents',
      },
      {
        path: 'audit',
        loadComponent: () => import('./features/audit').then((m) => m.AdminAuditComponent),
        title: 'pesmin. admin | Audit logs',
      },
      {
        path: 'admins',
        loadComponent: () => import('./features/admins').then((m) => m.AdminAdminsComponent),
        title: 'pesmin. admin | Platform Administrators',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
