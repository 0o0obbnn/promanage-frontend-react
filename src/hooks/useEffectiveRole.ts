import { useAuthStore } from '@/stores/useAuthStore'
import { UserRole } from '@/types/global'

/**
 * Retrieve the authenticated role used by daily navigation and dashboard dispatch.
 * Preview state is reserved for explicit admin tools and must not change normal work.
 */
export const useEffectiveRole = (): UserRole => {
  const userInfo = useAuthStore((state) => state.userInfo)

  const code = userInfo?.roles?.[0]?.roleCode || ''
  const roleName = code.startsWith('ROLE_') ? code.substring(5) : code
  return roleName as UserRole
}
