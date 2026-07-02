/**
 * Typed API error class.
 * Thrown by request.ts interceptors; caught by TanStack Query's onError.
 * The interceptor NEVER shows toasts — that's QueryCache.onError's job.
 */
export interface FieldError {
  field: string
  message: string
}

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  /** RFC 9457 title：错误摘要（优先于 message 展示） */
  readonly title?: string
  /** RFC 9457 detail：具体描述 */
  readonly detail?: string
  /** 扩展 errors[]：422 字段级校验错误 */
  readonly fieldErrors?: FieldError[]
  /** 扩展 traceId：500 关联日志 */
  readonly traceId?: string

  constructor(
    message: string,
    status: number,
    code?: string,
    options?: {
      title?: string
      detail?: string
      fieldErrors?: FieldError[]
      traceId?: string
    },
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.title = options?.title
    this.detail = options?.detail
    this.fieldErrors = options?.fieldErrors
    this.traceId = options?.traceId
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError
}
