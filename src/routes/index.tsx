import { createBrowserRouter, Navigate } from 'react-router-dom'
import { RequireAuth as ProtectedRoute, PublicOnly as PublicRoute, RequirePermissions } from './composable-guards'
import { AuthLayout } from '../layouts/AuthLayout'
import { Login } from '../pages/auth/Login'
import { Register } from '../pages/auth/Register'
import { ForgotPassword } from '../pages/auth/ForgotPassword'

import { DefaultLayout } from '../layouts/DefaultLayout'
import { Dashboard } from '@/pages/dashboard'
import { ProjectList } from '@/pages/project/index'
import { ProjectDetail } from '@/pages/project/detail'
import { ProjectChangeList } from '@/pages/change/index'
import { ProjectChangeDetail } from '@/pages/change/detail'
import { DocumentCenter } from '@/pages/document/index'
import { DocumentDetail } from '@/pages/document/detail'
import { TestCenter } from '@/pages/test/index'
import { BugList } from '@/pages/test/bugs'
import { BugDetail } from '@/pages/test/bug-detail'
import { TaskWorkspace } from '@/pages/task/index'
import { SearchPage } from '@/pages/search/index'
import { NotificationsPage } from '@/pages/notification/index'
import { AdminLayout } from '@/pages/admin/AdminLayout'
import { AdminUsers } from '@/pages/admin/users'
import { AdminRoles } from '@/pages/admin/roles'
import { AdminOrganizations } from '@/pages/admin/organizations'
import { AdminPolicies } from '@/pages/admin/policies'
import { AdminAuditLogs } from '@/pages/admin/audit-logs'
import { SettingsPage } from '@/pages/settings'
import { InboxPage } from '@/pages/inbox'
import { UserProfilePage } from '@/pages/user'
import { FeedPage } from '@/pages/feed'
import { NotFoundPage } from '@/pages/error/NotFound'
import { ForbiddenPage } from '@/pages/error/Forbidden'
import { ServerErrorPage } from '@/pages/error/ServerError'

export const router = createBrowserRouter([
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      {
        path: 'login',
        element: <PublicRoute><Login /></PublicRoute>,
      },
      {
        path: 'register',
        element: <PublicRoute><Register /></PublicRoute>,
      },
      {
        path: 'forgot-password',
        element: <PublicRoute><ForgotPassword /></PublicRoute>,
      },
    ],
  },
  {
    path: '/',
    element: <ProtectedRoute><DefaultLayout /></ProtectedRoute>,
    children: [
      {
        path: 'dashboard',
        element: <Dashboard />,
      },
      {
        path: 'projects',
        element: <RequirePermissions permissions={['project:view']}><ProjectList /></RequirePermissions>,
      },
      {
        path: 'projects/:id',
        element: <RequirePermissions permissions={['project:view']}><ProjectDetail /></RequirePermissions>,
      },
      {
        path: 'changes',
        element: <RequirePermissions permissions={['change:view']}><ProjectChangeList /></RequirePermissions>,
      },
      {
        path: 'changes/:id',
        element: <RequirePermissions permissions={['change:view']}><ProjectChangeDetail /></RequirePermissions>,
      },
      {
        path: 'documents',
        element: <RequirePermissions permissions={['document:view']}><DocumentCenter /></RequirePermissions>,
      },
      {
        path: 'documents/:id',
        element: <RequirePermissions permissions={['document:view']}><DocumentDetail /></RequirePermissions>,
      },
      {
        path: 'test',
        element: <RequirePermissions permissions={['test:view']}><TestCenter /></RequirePermissions>,
      },
      {
        path: 'test/bugs',
        element: <RequirePermissions permissions={['test:view']}><BugList /></RequirePermissions>,
      },
      {
        path: 'test/bugs/:id',
        element: <RequirePermissions permissions={['test:view']}><BugDetail /></RequirePermissions>,
      },
      {
        path: 'tasks',
        element: <RequirePermissions permissions={['task:view']}><TaskWorkspace /></RequirePermissions>,
      },
      {
        path: 'search',
        element: <SearchPage />,
      },
      {
        path: 'notifications',
        element: <NotificationsPage />,
      },
      {
        path: 'inbox',
        element: <InboxPage />,
      },
      {
        path: 'feed',
        element: <FeedPage />,
      },
      {
        path: 'user',
        element: <UserProfilePage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
      {
        path: 'admin',
        element: (
          <RequirePermissions permissions={['user:view', 'role:view', 'org:view', 'policy:view', 'audit:view']}>
            <AdminLayout />
          </RequirePermissions>
        ),
        children: [
          { path: 'users', element: <RequirePermissions permissions={['user:view']}><AdminUsers /></RequirePermissions> },
          { path: 'roles', element: <RequirePermissions permissions={['role:view']}><AdminRoles /></RequirePermissions> },
          { path: 'organizations', element: <RequirePermissions permissions={['org:view']}><AdminOrganizations /></RequirePermissions> },
          { path: 'policies', element: <RequirePermissions permissions={['policy:view']}><AdminPolicies /></RequirePermissions> },
          { path: 'audit-logs', element: <RequirePermissions permissions={['audit:view']}><AdminAuditLogs /></RequirePermissions> },
          { path: '', element: <Navigate to="users" replace /> },
        ],
      },
      {
        path: '403',
        element: <ForbiddenPage />,
      },
      {
        path: '500',
        element: <ServerErrorPage />,
      },
      {
        path: '',
        element: <Navigate to="/dashboard" replace />,
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
