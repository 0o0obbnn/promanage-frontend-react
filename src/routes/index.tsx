/* eslint-disable react-refresh/only-export-components */
import { createBrowserRouter, Navigate } from 'react-router-dom'
import { ProtectedRoute, PublicRoute } from './guards'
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
        element: <ProjectList />,
      },
      {
        path: 'projects/:id',
        element: <ProjectDetail />,
      },
      {
        path: 'changes',
        element: <ProjectChangeList />,
      },
      {
        path: 'changes/:id',
        element: <ProjectChangeDetail />,
      },
      {
        path: 'documents',
        element: <DocumentCenter />,
      },
      {
        path: 'documents/:id',
        element: <DocumentDetail />,
      },
      {
        path: 'test',
        element: <TestCenter />,
      },
      {
        path: 'test/bugs',
        element: <BugList />,
      },
      {
        path: 'test/bugs/:id',
        element: <BugDetail />,
      },
      {
        path: 'tasks',
        element: <TaskWorkspace />,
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

