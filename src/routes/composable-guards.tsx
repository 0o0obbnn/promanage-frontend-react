import React, { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/useAuthStore'
import { Button } from '@/components/ui/button'

interface GuardProps {
  children: React.ReactNode
}

/** Requires an authenticated session (token present). */
export const RequireAuth = ({ children }: GuardProps) => {
  const token = useAuthStore((state) => state.token)
  const permissions = useAuthStore((state) => state.permissions)
  const permissionLoadState = useAuthStore((state) => state.permissionLoadState)
  const ensurePermissionsLoaded = useAuthStore((state) => state.ensurePermissionsLoaded)

  useEffect(() => {
    if (token && permissions.length === 0 && permissionLoadState !== 'loading' && permissionLoadState !== 'failed') {
      ensurePermissionsLoaded()
    }
  }, [token, permissions.length, permissionLoadState, ensurePermissionsLoaded])

  if (!token) {
    return <Navigate to="/auth/login" replace />
  }
  return <>{children}</>
}


export const RequirePermissions = ({
  children,
  permissions,
  any = true,
}: GuardProps & { permissions: string[]; any?: boolean }) => {
  const token = useAuthStore((state) => state.token)
  const stored = useAuthStore((state) => state.permissions)
  const permissionLoadState = useAuthStore((state) => state.permissionLoadState)
  const ensurePermissionsLoaded = useAuthStore((state) => state.ensurePermissionsLoaded)

  useEffect(() => {
    if (token && permissionLoadState === 'idle') {
      ensurePermissionsLoaded()
    }
  }, [token, permissionLoadState, ensurePermissionsLoaded])

  if (permissionLoadState === 'loading' || permissionLoadState === 'idle') {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-zinc-500 font-mono text-xs">Checking permissions...</div>
      </div>
    )
  }

  if (permissionLoadState === 'failed') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-zinc-100">
        <div className="text-red-400 font-mono text-xs">Failed to load permissions.</div>
        <Button
          onClick={() => ensurePermissionsLoaded()}
          variant="outline"
          className="border-zinc-800 hover:border-indigo-500/30 hover:text-indigo-400 text-zinc-400 font-mono text-xs cursor-pointer h-8"
        >
          RETRY_LOAD
        </Button>
      </div>
    )
  }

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

export { RequireAuth as ProtectedRoute, PublicOnly as PublicRoute }

