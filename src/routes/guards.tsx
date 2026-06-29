/**
 * Route guards — re-exports from composable-guards.
 *
 * Backward-compatible names for existing route definitions.
 * New routes should import directly from composable-guards.tsx.
 */
export { RequireAuth as ProtectedRoute, PublicOnly as PublicRoute, RequirePermissions } from './composable-guards'

