import { get, post } from '../request'
import type { Workspace, WorkspaceCard, WorkspaceDashboard, PendingActions, SubscriptionFeedItem, MyChangeRequestItem } from '@/types/workspace'
import type { Document } from '@/types/document'
import type { Notification } from '@/types/notification'
import type { PageResult } from '@/types/global'

export const workspaceApi = {
  /**
   * 获取工作空间列表
   */
  list(): Promise<Workspace[]> {
    return get<Workspace[]>('/api/v1/workspaces')
  },

  /**
   * 获取工作空间详情
   */
  get(id: number): Promise<Workspace> {
    return get<Workspace>(`/api/v1/workspaces/${id}`)
  },

  /**
   * 获取当前用户角色所对应的个性化卡片列表
   */
  getCards(role?: string): Promise<WorkspaceCard[]> {
    return get<WorkspaceCard[]>('/api/v1/workspaces/personalized-cards', role ? { params: { role } } : undefined)
  },

  /**
   * 保存个性化卡片的拖拽排序顺序
   */
  saveCardOrder(cardIds: string[], role?: string): Promise<{ success: boolean }> {
    return post<{ success: boolean }>('/api/v1/workspaces/personalized-cards/order', { cardIds }, role ? { params: { role } } : undefined)
  },

  /**
   * 获取工作台仪表盘数据
   */
  getDashboard(): Promise<WorkspaceDashboard> {
    return get<WorkspaceDashboard>('/api/v1/workspaces/dashboard')
  },

  /**
   * 获取待处理事项
   */
  getPendingActions(): Promise<PendingActions> {
    return get<PendingActions>('/api/v1/workspaces/pending-actions')
  },

  /**
   * 获取最近文档列表
   */
  getRecentDocuments(): Promise<Document[]> {
    return get<Document[]>('/api/v1/workspaces/recent-documents')
  },

  /**
   * 获取活动流（我的最新通知）
   */
  getActivityStream(): Promise<Notification[]> {
    return get<Notification[]>('/api/v1/workspaces/activity-stream')
  },

  /**
   * 分页获取我的变更请求列表
   */
  getMyChangeRequests(page = 1, pageSize = 20): Promise<PageResult<MyChangeRequestItem>> {
    return get<PageResult<MyChangeRequestItem>>('/api/v1/workspaces/my-change-requests', {
      params: { page, pageSize }
    })
  },

  /**
   * 获取订阅动态列表
   */
  getSubscriptionFeed(): Promise<SubscriptionFeedItem[]> {
    return get<SubscriptionFeedItem[]>('/api/v1/workspaces/subscription-feed')
  }
}

export default workspaceApi


