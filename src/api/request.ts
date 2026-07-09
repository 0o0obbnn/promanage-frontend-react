/**
 * Axios HTTP client — clean version.
 *
 * This file is a pure transport layer:
 *   - Adds Authorization header
 *   - Handles 401 with a single-concurrency refreshPromise (no subscribe/notify list)
 *   - Throws typed ApiError on every failure (never shows toasts)
 *   - Never deduplicates (TanStack Query handles that by queryKey)
 *
 * Error presentation lives in lib/query-client.ts (QueryCache.onError).
 */
import axios, { type AxiosInstance, type AxiosRequestConfig, type AxiosError } from 'axios'
import { ApiError, type FieldError } from '@/lib/errors'
import type { ApiResponse, ProblemDetail } from '@/types/global'
import { SecureStorage } from '@/utils/storage'
import {
  getToken,
  getRefreshToken,
  setToken,
  setRefreshToken,
  removeToken,
  removeRefreshToken,
  USER_INFO_KEY,
} from '@/utils/auth'

function normalizeApiBaseUrl(rawBaseUrl?: string): string {
  const trimmed = (rawBaseUrl || '').trim()
  return trimmed ? trimmed.replace(/\/+$/, '').replace(/\/api\/v1$/, '') : ''
}

const service: AxiosInstance = axios.create({
  baseURL: normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
  timeout: 30000,
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  headers: { 'Content-Type': 'application/json' },
})

// ── Token Refresh (single mechanism — no subscribe/notify list) ──
let refreshPromise: Promise<string> | null = null

async function doRefresh(): Promise<string> {
  const rt = getRefreshToken()
  if (!rt) throw new ApiError('No refresh token', 401)

  const resp = await axios.post<{ token: string; refreshToken: string }>(
    `${service.defaults.baseURL}/api/v1/auth/refresh`,
    { refreshToken: rt },
    { withCredentials: true, timeout: 10000 },
  )
  const { token, refreshToken } = resp.data
  setToken(token)
  setRefreshToken(refreshToken)
  return token
}

// ── Request Interceptor ──
service.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ── Problem Details (RFC 9457) 解析 ──
// 后端非 2xx 响应统一为 application/problem+json（ADR 0004 / 治理版API设计.md §三）。
// 容错：Content-Type 不可靠时，仍按 body 结构（含 type/title/status 之一）识别。
function isProblemLike(body: unknown): body is ProblemDetail {
  if (typeof body !== 'object' || body === null) return false
  const p = body
  // 拒绝成功信封（含 code/data），避免把 200 信封误判为 problem
  if ('code' in p && 'data' in p) return false
  return 'type' in p || 'title' in p || 'status' in p || 'detail' in p || 'errors' in p
}

/**
 * 从 HTTP 错误响应体解析 problem+json，构造携带 title/detail/errors 的 ApiError。
 * 兼容三种 body 形态：① RFC 9457 problem ② 旧信封 ApiResponse ③ 纯文本/无 body。
 *
 * 导出以供单元测试直接覆盖解析分支（不发起真实 HTTP）。
 */
export function toApiError(error: AxiosError): ApiError {
  const status = error.response?.status ?? 0
  const body = error.response?.data
  const fallback = error.message || '网络错误'

  // ① RFC 9457 problem+json（isProblemLike 的类型谓词已把 body 收窄为 ProblemDetail）
  if (isProblemLike(body)) {
    const problem = body
    const display = problem.title || problem.detail || fallback
    const fieldErrors: FieldError[] | undefined =
      Array.isArray(problem.errors) && problem.errors.length > 0
        ? problem.errors.map((e) => ({ field: e.field, message: e.message }))
        : undefined
    return new ApiError(display, status, problem.code != null ? String(problem.code) : undefined, {
      title: problem.title,
      detail: problem.detail,
      fieldErrors,
      traceId: problem.traceId,
    })
  }

  // ② 旧 Result 信封（过渡期兼容）
  // 网络边界:错误响应体结构不可静态保证。
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  const envelope = body as ApiResponse | undefined
  if (envelope && typeof envelope.code === 'number' && typeof envelope.message === 'string') {
    return new ApiError(envelope.message || fallback, status, String(envelope.code))
  }

  // ③ 纯文本/无 body
  return new ApiError(fallback, status)
}

// ── Response Interceptor ──
service.interceptors.response.use(
  (response) => {
    if (response.config.responseType === 'blob') {
      return response.data
    }
    
    // 网络边界:response.data 是未经校验的 HTTP 响应体,按信封结构解释。
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const { code, message: msg, data } = response.data as ApiResponse
    if (code === 200) {
      return data
    }
    // Business error from backend (non-200 code) → typed ApiError
    throw new ApiError(msg || '请求失败', code, String(code))
  },
  async (error: AxiosError) => {
    // Axios config 扩展字段(_retry),网络边界,无法静态收窄。
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean }

    // Ignore cancelled requests
    if (axios.isCancel(error)) {
      return Promise.reject(error)
    }

    // 401 → attempt single-concurrency refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true
      try {
        if (!refreshPromise) {
          refreshPromise = doRefresh().finally(() => {
            refreshPromise = null
          })
        }
        const newToken = await refreshPromise
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`
        }
        return service(originalRequest)
      } catch (err: unknown) {
        // Refresh failed → clear auth, redirect
        removeToken()
        removeRefreshToken()
        SecureStorage.removeItem(USER_INFO_KEY)
        const path = window.location.pathname
        const whiteList = ['/auth/login', '/auth/register', '/auth/forgot-password']
        if (!whiteList.includes(path)) {
          window.dispatchEvent(new CustomEvent('auth:expired'))
        }
        throw new ApiError('登录已过期，请重新登录', 401, undefined, {
          detail: err instanceof Error ? err.message : String(err)
        })
      }
    }

    // Non-401 or retried-401 → 解析 problem+json（或兼容旧信封）→ ApiError
    throw toApiError(error)
  },
)

// ── Typed helpers ──
export function get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return service.get(url, config)
}

export function post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  return service.post(url, data, config)
}

export function put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  return service.put(url, data, config)
}

export function del<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
  return service.delete(url, config)
}

export const fetchBlob = async (url: string): Promise<Blob> => {
  return service.get(url, { responseType: 'blob' })
}

export default service
