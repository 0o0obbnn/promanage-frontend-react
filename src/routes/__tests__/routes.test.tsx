import React from 'react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute, PublicRoute, RequirePermissions } from '../composable-guards'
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
    useAuthStore.setState({ token: 'mock-token', permissions: ['project:view'], permissionLoadState: 'loaded' })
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
    useAuthStore.setState({ token: 'mock-token', permissions: ['admin:write'], permissionLoadState: 'loaded' })
    render(
      <MemoryRouter initialEntries={['/admin-test-only']}>
        <Routes>
          <Route path="/admin-test-only" element={<RequirePermissions permissions={['admin:write']}><div>Admin</div></RequirePermissions>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Admin')).toBeInTheDocument()
  })

  it('should render checking permissions loading state and reactively transition when loaded', () => {
    useAuthStore.setState({ token: 'mock-token', permissionLoadState: 'loading', permissions: [] })
    render(
      <MemoryRouter initialEntries={['/admin-test-only']}>
        <Routes>
          <Route path="/admin-test-only" element={<RequirePermissions permissions={['admin:write']}><div>Admin</div></RequirePermissions>} />
          <Route path="/403" element={<div>Forbidden</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Checking permissions...')).toBeInTheDocument()
    expect(screen.queryByText('Forbidden')).not.toBeInTheDocument()
    expect(screen.queryByText('Admin')).not.toBeInTheDocument()

    act(() => {
      useAuthStore.setState({ permissionLoadState: 'loaded', permissions: ['admin:write'] })
    })

    expect(screen.getByText('Admin')).toBeInTheDocument()
    expect(screen.queryByText('Checking permissions...')).not.toBeInTheDocument()
  })

  it('should render checking permissions loading state and reactively redirect to 403 on insufficient permissions', () => {
    useAuthStore.setState({ token: 'mock-token', permissionLoadState: 'loading', permissions: [] })
    render(
      <MemoryRouter initialEntries={['/admin-test-only']}>
        <Routes>
          <Route path="/admin-test-only" element={<RequirePermissions permissions={['admin:write']}><div>Admin</div></RequirePermissions>} />
          <Route path="/403" element={<div>Forbidden</div>} />
        </Routes>
      </MemoryRouter>
    )
    expect(screen.getByText('Checking permissions...')).toBeInTheDocument()

    act(() => {
      useAuthStore.setState({ permissionLoadState: 'loaded', permissions: ['project:view'] })
    })

    expect(screen.getByText('Forbidden')).toBeInTheDocument()
    expect(screen.queryByText('Checking permissions...')).not.toBeInTheDocument()
  })

  it('should render failed to load UI and trigger retry when clicking RETRY_LOAD', () => {
    const ensureMock = vi.fn().mockResolvedValue({ success: true, data: [] })
    
    // Set state to failed and spy on ensurePermissionsLoaded
    useAuthStore.setState({
      token: 'mock-token',
      permissions: [],
      permissionLoadState: 'failed',
      ensurePermissionsLoaded: ensureMock
    })

    const { getByText } = render(
      <MemoryRouter initialEntries={['/admin-test-only']}>
        <Routes>
          <Route path="/admin-test-only" element={<RequirePermissions permissions={['admin:write']}><div>Admin</div></RequirePermissions>} />
        </Routes>
      </MemoryRouter>
    )

    expect(getByText('Failed to load permissions.')).toBeInTheDocument()
    const retryButton = getByText('RETRY_LOAD')
    expect(retryButton).toBeInTheDocument()
    
    retryButton.click()
    expect(ensureMock).toHaveBeenCalledTimes(1)
  })
})
