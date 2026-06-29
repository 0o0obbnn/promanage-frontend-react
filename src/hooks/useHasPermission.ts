import { useAuthStore } from '@/stores/useAuthStore'

/**
 * Hook to reactively check if the current user has a specific permission.
 */
export function useHasPermission(permission: string): boolean {
  return useAuthStore((state) => state.hasPermission(permission))
}
