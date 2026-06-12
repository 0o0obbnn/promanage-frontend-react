/**
 * 工作空间相关类型定义
 */

export interface Workspace {
  id: number
  name: string
  code: string
  description?: string
  logo?: string
  status: 'ACTIVE' | 'ARCHIVED'
  createdAt: string
  updatedAt: string
}

export type WorkspaceCardType = 'METRIC' | 'LIST' | 'CHART'

export interface WorkspaceCard {
  id: string
  title: string
  type: WorkspaceCardType
  componentName: string
  role: 'ROLE_PROJECT_MANAGER' | 'ROLE_DEVELOPER' | 'ROLE_QA'
  size: 'small' | 'medium' | 'large'
  config?: Record<string, unknown>
}

export interface WorkspaceDashboard {
  pendingTaskCount: number
  unreadNotificationCount: number
  pendingApprovalCount: number
  subscribedProjectCount: number
  myDocumentCount: number
}

export interface PendingItem {
  id: number
  title: string
  type: string
  projectId?: number | null
  createdAt: string
}

export interface PendingActions {
  pendingApprovals: PendingItem[]
  assignedTasks: PendingItem[]
  unreadNotifications: PendingItem[]
}

export interface SubscriptionFeedItem {
  id: number
  activityType: string
  content: string
  targetName?: string | null
  actorName?: string | null
  createdAt: string
}

export interface MyChangeRequestItem {
  id: number
  title: string
  status: string
  projectName?: string | null
  createdAt: string
  updatedAt: string
  relation: 'CREATED' | 'PENDING_APPROVAL'
}

