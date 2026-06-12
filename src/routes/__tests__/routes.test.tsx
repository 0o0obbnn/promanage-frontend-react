import React from 'react'
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute, PublicRoute } from '../guards'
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
})
