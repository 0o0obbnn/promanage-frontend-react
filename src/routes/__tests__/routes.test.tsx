import React from 'react'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute, PublicRoute, RequirePermissions } from '../guards'
import { useAuthStore } from '../../stores/useAuthStore'

describe('Route Guards', () => {
  beforeEach(() => {
    useAuthStore.setState({
      token: '',
      refreshToken: '',
      userInfo: null,
      permissions: [],
      permissionLoadState: 'idle',
      permissionLoadError: null
    })
  })

  it('should redirect unauthorized user to login', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<ProtectedRoute><div>Dashboard</div></ProtectedRoute>} />
          <Route path="/auth/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Login Page')).toBeInTheDocument()
  })

  it('should allow authorized user to dashboard', () => {
    useAuthStore.setState({ token: 'mock-token' })
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<ProtectedRoute><div>Dashboard</div></ProtectedRoute>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('should redirect logged-in user away from login page', () => {
    useAuthStore.setState({ token: 'mock-token' })
    render(
      <MemoryRouter initialEntries={['/auth/login']}>
        <Routes>
          <Route path="/auth/login" element={<PublicRoute><div>Login Page</div></PublicRoute>} />
          <Route path="/dashboard" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
  })

  it('should redirect unauthorized user to 403 on permission check', () => {
    useAuthStore.setState({ token: 'mock-token', permissions: ['project:view'] })
    render(
      <MemoryRouter initialEntries={['/admin-test-only']}>
        <Routes>
          <Route path="/admin-test-only" element={<RequirePermissions permissions={['admin:write']}><div>Admin</div></RequirePermissions>} />
          <Route path="/403" element={<div>Forbidden</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Forbidden')).toBeInTheDocument()
  })

  it('should allow user with required permission to access page', () => {
    useAuthStore.setState({ token: 'mock-token', permissions: ['admin:write'] })
    render(
      <MemoryRouter initialEntries={['/admin-test-only']}>
        <Routes>
          <Route path="/admin-test-only" element={<RequirePermissions permissions={['admin:write']}><div>Admin</div></RequirePermissions>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Admin')).toBeInTheDocument()
  })
})
