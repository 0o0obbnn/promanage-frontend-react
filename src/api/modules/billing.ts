/**
 * 计费订阅 API（M4 计费最小可用）
 * 契约：docs/current/03-shared-contract/openapi.yaml — /api/v1/billing/*
 */
import { get, post } from '../request'

export interface BillingPlan {
  code: string
  name: string
  /** 月价格（元，0=免费，-1=联系销售） */
  priceCnyPerMonth: number
  maxSeats: number
  maxProjects: number
  maxDocuments: number
  maxTasks: number
  storageGb: number
  features: string[]
}

export interface OrganizationSubscription {
  organizationId: number
  plan: string
  expiresAt?: string
  licensePlanType?: string
  licenseStatus?: string
  licenseSeatsQuota?: number
  licenseValidUntil?: string
  usedProjects?: number
  usedDocuments?: number
  usedTasks?: number
}

const BASE = '/api/v1/billing'

export const billingApi = {
  listPlans(): Promise<BillingPlan[]> {
    return get<BillingPlan[]>(`${BASE}/plans`)
  },
  getSubscription(orgId: number): Promise<OrganizationSubscription> {
    return get<OrganizationSubscription>(`${BASE}/organizations/${orgId}/subscription`)
  },
  /** 开通/变更订阅（组织管理员），返回最新状态 */
  subscribe(orgId: number, plan: string, months = 12): Promise<OrganizationSubscription> {
    return post<OrganizationSubscription>(`${BASE}/organizations/${orgId}/subscription`, { plan, months })
  },
}
