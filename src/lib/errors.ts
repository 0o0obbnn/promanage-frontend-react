/**
 * Typed API error class.
 * Thrown by request.ts interceptors; caught by TanStack Query's onError.
 * The interceptor NEVER shows toasts — that's QueryCache.onError's job.
 */
export class ApiError extends Error {
  readonly status: number
  readonly code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError
}
