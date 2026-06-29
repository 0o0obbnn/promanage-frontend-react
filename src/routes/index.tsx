/* eslint-disable react-refresh/only-export-components */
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

const NotFoundPlaceholder = () => <div>404 Not Found</div>

const ForbiddenPage = () => (
  <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-zinc-100">
    <h1 className="text-2xl font-bold font-mono text-indigo-400">403 // FORBIDDEN</h1>
    <p className="text-zinc-500 text-xs font-mono">ACCESS_DENIED: INSUFFICIENT_PERMISSIONS</p>
  </div>
)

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
        path: '403',
        element: <ForbiddenPage />,
      },
      {
        path: '',
        element: <Navigate to="/dashboard" replace />,
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPlaceholder />,
  },
])

