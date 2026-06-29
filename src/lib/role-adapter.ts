/**
 * Maps backend roleCode (dirty, ROLE_ prefix, duplicates) → clean frontend UserRole.
 *
 * Handles:
 *   - ROLE_ prefix stripping
 *   - Alias dedup: TESTER→QA, PM/MANAGER→PROJECT_MANAGER, ADMIN→SUPER_ADMIN
 *   - Unknown codes → null (fail-loud, not silent default)
 *
 * Replaces every `roleCode.startsWith('ROLE_') ? roleCode.substring(5) : roleCode` pattern.
 */
import type { UserInfo, UserRole } from '@/schemas/auth'

const ROLE_CODE_MAP: Record<string, UserRole> = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'SUPER_ADMIN',
  PROJECT_MANAGER: 'PROJECT_MANAGER',
  PM: 'PROJECT_MANAGER',
  MANAGER: 'PROJECT_MANAGER',
  EXECUTIVE: 'EXECUTIVE',
  PRODUCT_MANAGER: 'PRODUCT_MANAGER',
  DEVELOPER: 'DEVELOPER',
  QA: 'QA',
  TESTER: 'QA',
  EXTERNAL_VENDOR: 'EXTERNAL_VENDOR',
  EXTERNAL_AUDITOR: 'EXTERNAL_AUDITOR',
  EXTERNAL_CUSTOMER: 'EXTERNAL_CUSTOMER',
}

/**
 * Normalize a raw backend roleCode → canonical frontend UserRole, or null if unrecognized.
 */
export function normalizeRoleCode(rawCode: string): UserRole | null {
  const stripped = rawCode.startsWith('ROLE_') ? rawCode.substring(5) : rawCode
  return ROLE_CODE_MAP[stripped] ?? null
}

/**
 * Get the primary (first) role from a UserInfo, normalized.
 * Returns null if user is null, has no roles, or the roleCode is unrecognized.
 */
export function getPrimaryRole(user: UserInfo | null): UserRole | null {
  if (!user?.roles?.length) return null
  const roles = user.roles
    .map((r) => normalizeRoleCode(r.roleCode))
    .filter((r): r is UserRole => r !== null)
  if (roles.includes('SUPER_ADMIN')) {
    return 'SUPER_ADMIN'
  }
  return roles[0] || null
}
