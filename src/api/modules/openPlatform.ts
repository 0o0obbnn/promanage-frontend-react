/**
 * 开放平台 API（Webhook + API Token）
 * 契约：docs/current/03-shared-contract/openapi.yaml — /api/v1/open-platform/*
 */
import { get, post, put, del } from '../request'

export interface Webhook {
  id: number
  organizationId: number
  name: string
  url: string
  secret?: string
  /** 订阅事件类型，逗号分隔（'*'=全部） */
  events: string
  /** 0 启用 1 停用 */
  status: number
  lastDeliveryAt?: string
  lastDeliveryOk?: boolean
  createTime?: string
  updateTime?: string
}

export interface CreateWebhookParams {
  name: string
  url: string
  secret?: string
  events?: string
}

export interface UpdateWebhookParams {
  name?: string
  url?: string
  secret?: string
  events?: string
  status?: 'ENABLED' | 'DISABLED'
}

export interface ApiToken {
  id: number
  organizationId: number
  userId: number
  name: string
  /** 明文前缀（pmp_ 开头），仅列表展示用 */
  tokenPrefix: string
  scopes: string
  /** 0 有效 1 已吊销 */
  status: number
  expiresAt?: string
  lastUsedAt?: string
  createTime?: string
}

export interface CreateApiTokenParams {
  name: string
  scopes?: string
  expiresAt?: string
}

/** 签发响应：明文 token 仅此一次返回 */
export interface ApiTokenCreated {
  id: number
  token: string
  tokenPrefix: string
  name: string
}

const BASE = '/api/v1/open-platform'

export const openPlatformApi = {
  // ── Webhook ──
  listWebhooks(): Promise<Webhook[]> {
    return get<Webhook[]>(`${BASE}/webhooks`)
  },
  createWebhook(params: CreateWebhookParams): Promise<Webhook> {
    return post<Webhook>(`${BASE}/webhooks`, params)
  },
  updateWebhook(id: number, params: UpdateWebhookParams): Promise<Webhook> {
    return put<Webhook>(`${BASE}/webhooks/${id}`, params)
  },
  deleteWebhook(id: number): Promise<void> {
    return del<void>(`${BASE}/webhooks/${id}`)
  },

  // ── API Token ──
  listTokens(): Promise<ApiToken[]> {
    return get<ApiToken[]>(`${BASE}/tokens`)
  },
  createToken(params: CreateApiTokenParams): Promise<ApiTokenCreated> {
    return post<ApiTokenCreated>(`${BASE}/tokens`, params)
  },
  revokeToken(id: number): Promise<ApiToken> {
    return post<ApiToken>(`${BASE}/tokens/${id}/revoke`)
  },
  deleteToken(id: number): Promise<void> {
    return del<void>(`${BASE}/tokens/${id}`)
  },
}
