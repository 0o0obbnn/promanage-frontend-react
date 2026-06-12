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
import { ApiError } from '@/lib/errors'
import type { ApiResponse } from '@/types/global'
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

// ── Response Interceptor ──
service.interceptors.response.use(
  (response) => {
    const { code, message: msg, data } = response.data as ApiResponse
    if (code === 200) {
      return data
    }
    // Business error from backend (non-200 code) → typed ApiError
    throw new ApiError(msg || '请求失败', code, String(code))
  },
  async (error: AxiosError) => {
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
      } catch {
        // Refresh failed → clear auth, redirect
        removeToken()
        removeRefreshToken()
        SecureStorage.removeItem(USER_INFO_KEY)
        const path = window.location.pathname
        const whiteList = ['/auth/login', '/auth/register', '/auth/forgot-password']
        if (!whiteList.includes(path)) {
          window.location.href = '/auth/login'
        }
        throw new ApiError('登录已过期，请重新登录', 401)
      }
    }

    // Non-401 or retried-401 → normalize to ApiError
    const status = error.response?.status
    const respData = error.response?.data as ApiResponse | undefined
    const message = respData?.message || error.message || '网络错误'
    throw new ApiError(message, status ?? 0)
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

export default service
