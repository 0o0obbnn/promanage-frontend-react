import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '../stores/useAuthStore'

interface RouteProps {
  children: React.ReactNode
}

export const ProtectedRoute = ({ children }: RouteProps) => {
  const token = useAuthStore((state) => state.token)
  if (!token) {
    return <Navigate to="/auth/login" replace />
  }
  return <>{children}</>
}

export const PublicRoute = ({ children }: RouteProps) => {
  const token = useAuthStore((state) => state.token)
  if (token) {
    return <Navigate to="/dashboard" replace />
  }
  return <>{children}</>
}
