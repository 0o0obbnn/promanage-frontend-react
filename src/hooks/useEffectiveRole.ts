import { useAuthStore } from '@/stores/useAuthStore'
import { getPrimaryRole } from '@/lib/role-adapter'
import type { UserRole } from '@/schemas/auth'

/**
 * The authenticated user's primary role, normalized.
 * Used for navigation, dashboard dispatch, and permission checks.
 *
 * Replaces the old pattern: `roleCode.startsWith('ROLE_') ? roleCode.substring(5) : roleCode`
 */
export const useEffectiveRole = (): UserRole | null => {
  const userInfo = useAuthStore((state) => state.userInfo)
  return getPrimaryRole(userInfo)
}
