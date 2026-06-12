import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/useAuthStore'

interface GuardProps {
  children: React.ReactNode
}

/** Requires an authenticated session (token present). */
export const RequireAuth = ({ children }: GuardProps) => {
  const token = useAuthStore((state) => state.token)
  if (!token) {
    return <Navigate to="/auth/login" replace />
  }
  return <>{children}</>
}

/** Requires at least one of the given permissions (OR logic, explicit). */
export const RequirePermissions = ({
  children,
  permissions,
  any = true,
}: GuardProps & { permissions: string[]; any?: boolean }) => {
  const stored = useAuthStore.getState().permissions
  const check = any
    ? permissions.some((p) => stored.includes(p))
    : permissions.every((p) => stored.includes(p))
  if (!check) {
    return <Navigate to="/403" replace />
  }
  return <>{children}</>
}

/** Prevents authenticated users from seeing public-only pages. */
export const PublicOnly = ({ children }: GuardProps) => {
  const token = useAuthStore((state) => state.token)
  if (token) {
    return <Navigate to="/dashboard" replace />
  }
  return <>{children}</>
}
