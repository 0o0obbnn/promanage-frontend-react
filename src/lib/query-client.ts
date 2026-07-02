/**
 * App-wide QueryClient factory.
 *
 * Single error-presentation layer: unexpected errors → toast via onError.
 * Expected domain errors (validation, not-found) are handled in components.
 * The axios interceptor in request.ts throws typed ApiError — this catches them.
 *
 * Usage: `const qc = createAppQueryClient()` in App.tsx.
 */
import { QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/lib/errors'
import { toast } from 'sonner'

function onError(error: unknown) {
  if (isApiError(error)) {
    if (error.status === 401) return // handled by token refresh / redirect in request.ts
    // problem+json：优先展示 title（摘要），detail 仅在显著不同时附加
    const display = error.title || error.message
    if (error.detail && error.detail !== display) {
      toast.error(display, { description: error.detail })
    } else {
      toast.error(display)
    }
  } else if (error instanceof Error) {
    toast.error(error.message)
  }
}

export function createAppQueryClient(): QueryClient {
  const qc = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: 5 * 60 * 1000, // 5 minutes
      },
    },
  })

  // Subscribe to query errors — single toast layer.
  // Components can opt-out per-query with `meta: { silent: true }`.
  qc.getQueryCache().subscribe(({ type, query }) => {
    if (type === 'updated' && query.state.status === 'error') {
      const meta = query.meta
      if (meta && typeof meta === 'object' && 'silent' in meta && meta.silent) return
      onError(query.state.error)
    }
  })

  // Subscribe to mutation errors — single toast layer.
  qc.getMutationCache().subscribe(({ type, mutation }) => {
    if (type === 'updated' && mutation.state.status === 'error') {
      const meta = mutation.meta
      if (meta && typeof meta === 'object' && 'silent' in meta && meta.silent) return
      onError(mutation.state.error)
    }
  })

  return qc
}
