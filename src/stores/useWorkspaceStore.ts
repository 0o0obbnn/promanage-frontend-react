import { create } from 'zustand'
import { workspaceApi } from '@/api/modules/workspace'
import { useAuthStore } from './useAuthStore'
import type { Result } from '@/types/result'
import { ok, err } from '@/types/result'
import type { Workspace, WorkspaceCard, WorkspaceDashboard, PendingActions, SubscriptionFeedItem, MyChangeRequestItem } from '@/types/workspace'
import type { Document } from '@/types/document'
import type { Notification } from '@/types/notification'

interface WorkspaceState {
  workspaces: Workspace[]
  activeWorkspace: Workspace | null
  cards: WorkspaceCard[]
  loadingCount: number
  loading: () => boolean

  // Dashboard Aggregations
  dashboardData: WorkspaceDashboard | null
  pendingActions: PendingActions | null
  recentDocuments: Document[]
  activityStream: Notification[]
  myChangeRequests: MyChangeRequestItem[]
  myChangeRequestsTotal: number
  subscriptionFeed: SubscriptionFeedItem[]

  // Actions
  fetchWorkspaces: () => Promise<Result<Workspace[], string>>
  fetchActiveWorkspace: (id: number) => Promise<Result<Workspace, string>>
  fetchPersonalizedCards: () => Promise<Result<WorkspaceCard[], string>>
  saveCardOrder: (cardIds: string[]) => Promise<Result<{ success: boolean }, string>>
  fetchDashboard: () => Promise<Result<WorkspaceDashboard, string>>
  fetchPendingActions: () => Promise<Result<PendingActions, string>>
  fetchRecentDocuments: () => Promise<Result<Document[], string>>
  fetchActivityStream: () => Promise<Result<Notification[], string>>
  fetchMyChangeRequests: (page?: number, pageSize?: number) => Promise<Result<MyChangeRequestItem[], string>>
  fetchSubscriptionFeed: () => Promise<Result<SubscriptionFeedItem[], string>>
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => {
  const incrementLoading = () => set((state) => ({ loadingCount: state.loadingCount + 1 }))
  const decrementLoading = () => set((state) => ({ loadingCount: Math.max(0, state.loadingCount - 1) }))

  return {
    workspaces: [],
    activeWorkspace: null,
    cards: [],
    loadingCount: 0,
    loading: () => get().loadingCount > 0,

    dashboardData: null,
    pendingActions: null,
    recentDocuments: [],
    activityStream: [],
    myChangeRequests: [],
    myChangeRequestsTotal: 0,
    subscriptionFeed: [],

    fetchWorkspaces: async () => {
      incrementLoading()
      try {
        const res = await workspaceApi.list()
        set({ workspaces: res || [] })
        return ok(res)
      } catch (e) {
        console.error('Fetch workspaces failed:', e)
        return err(e instanceof Error ? e.message : '获取工作空间列表失败')
      } finally {
        decrementLoading()
      }
    },

    fetchActiveWorkspace: async (id) => {
      incrementLoading()
      try {
        const res = await workspaceApi.get(id)
        set({ activeWorkspace: res })
        return ok(res)
      } catch (e) {
        console.error('Fetch active workspace failed:', e)
        return err(e instanceof Error ? e.message : '获取工作空间详情失败')
      } finally {
        decrementLoading()
      }
    },

    fetchPersonalizedCards: async () => {
      incrementLoading()
      try {
        const activeRole = useAuthStore.getState().userRole()
        const res = await workspaceApi.getCards(activeRole)
        set({ cards: res || [] })
        return ok(res || [])
      } catch (e) {
        console.error('Fetch personalized cards failed:', e)
        return err(e instanceof Error ? e.message : '获取个性化卡片失败')
      } finally {
        decrementLoading()
      }
    },

    saveCardOrder: async (cardIds) => {
      try {
        const activeRole = useAuthStore.getState().userRole()
        const res = await workspaceApi.saveCardOrder(cardIds, activeRole)
        const currentCards = get().cards
        const sortedCards = [...currentCards].sort(
          (a, b) => cardIds.indexOf(a.id) - cardIds.indexOf(b.id)
        )
        set({ cards: sortedCards })
        return ok(res)
      } catch (e) {
        console.error('Save card order failed:', e)
        return err(e instanceof Error ? e.message : '保存卡片顺序失败')
      }
    },

    fetchDashboard: async () => {
      incrementLoading()
      try {
        const res = await workspaceApi.getDashboard()
        set({ dashboardData: res })
        return ok(res)
      } catch (e) {
        console.error('Fetch dashboard data failed:', e)
        return err(e instanceof Error ? e.message : '获取仪表盘数据失败')
      } finally {
        decrementLoading()
      }
    },

    fetchPendingActions: async () => {
      incrementLoading()
      try {
        const res = await workspaceApi.getPendingActions()
        set({ pendingActions: res })
        return ok(res)
      } catch (e) {
        console.error('Fetch pending actions failed:', e)
        return err(e instanceof Error ? e.message : '获取待处理事项失败')
      } finally {
        decrementLoading()
      }
    },

    fetchRecentDocuments: async () => {
      incrementLoading()
      try {
        const res = await workspaceApi.getRecentDocuments()
        set({ recentDocuments: res || [] })
        return ok(res)
      } catch (e) {
        console.error('Fetch recent documents failed:', e)
        return err(e instanceof Error ? e.message : '获取最近文档失败')
      } finally {
        decrementLoading()
      }
    },

    fetchActivityStream: async () => {
      incrementLoading()
      try {
        const res = await workspaceApi.getActivityStream()
        set({ activityStream: res || [] })
        return ok(res)
      } catch (e) {
        console.error('Fetch activity stream failed:', e)
        return err(e instanceof Error ? e.message : '获取动态流失败')
      } finally {
        decrementLoading()
      }
    },

    fetchMyChangeRequests: async (page = 1, pageSize = 20) => {
      incrementLoading()
      try {
        const res = await workspaceApi.getMyChangeRequests(page, pageSize)
        set({
          myChangeRequests: res.list || [],
          myChangeRequestsTotal: res.total || 0
        })
        return ok(res.list || [])
      } catch (e) {
        console.error('Fetch my change requests failed:', e)
        return err(e instanceof Error ? e.message : '获取我的变更请求失败')
      } finally {
        decrementLoading()
      }
    },

    fetchSubscriptionFeed: async () => {
      incrementLoading()
      try {
        const res = await workspaceApi.getSubscriptionFeed()
        set({ subscriptionFeed: res || [] })
        return ok(res)
      } catch (e) {
        console.error('Fetch subscription feed failed:', e)
        return err(e instanceof Error ? e.message : '获取订阅动态流失败')
      } finally {
        decrementLoading()
      }
    }
  }
})
