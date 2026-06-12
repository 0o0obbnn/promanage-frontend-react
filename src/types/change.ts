/**
 * 变更管理相关类型定义
 * 注：使用字符串字面量联合类型（HANDOFF.md §5.3）
 */

/** 变更请求状态
 * 状态机: DRAFT→SUBMITTED→UNDER_REVIEW→(APPROVED→IMPLEMENTING→IMPLEMENTED)/REJECTED→CLOSED
 * 旁路: CANCELLED
 */
export type ChangeStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'IMPLEMENTING'
  | 'IMPLEMENTED'
  | 'REJECTED'
  | 'CLOSED'
  | 'CANCELLED'

/** 变更类型 */
export type ChangeType = 'FEATURE' | 'BUGFIX' | 'OPTIMIZATION' | 'REFACTOR' | 'CONFIG' | 'OTHER'

/** 变更优先级 */
export type ChangePriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

/** 审批状态 */
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

/** 变更影响分析 */
export interface ChangeImpact {
  /** BE: impact_analysis text (single description) */
  impactAnalysis: string
  /** FE-only fields (no BE column, first iteration flag) */
  rollbackPlan?: string
  testStrategy?: string
}

/** 变更审批记录 */
export interface ChangeApproval {
  id: number
  changeId: number
  approverId: number
  approverName: string
  approverAvatar?: string
  status: ApprovalStatus
  comment?: string
  approvedAt?: string
  createdAt: string
  updatedAt: string
}

/** 变更请求 */
export interface ChangeRequest {
  id: number
  title: string
  description: string
  type: ChangeType
  status: ChangeStatus
  priority: ChangePriority
  /** BE: reason text */
  reason?: string
  requesterId: number
  requesterName: string
  requesterAvatar?: string
  /** BE: reviewer_id */
  reviewerId?: number
  reviewerName?: string
  /** BE: approved_by */
  approvedBy?: number
  projectId: number
  projectName: string
  /** BE: rejection_reason */
  rejectionReason?: string
  rejectedAt?: string
  /** BE: estimated_effort_hours */
  estimatedEffortHours?: number
  /** BE: actual_effort_hours */
  actualEffortHours?: number
  impact: ChangeImpact
  approvals: ChangeApproval[]
  completedAt?: string
  createdAt: string
  updatedAt: string
}

/** 变更查询参数 */
export interface ChangeQueryParams {
  page?: number
  pageSize?: number
  keyword?: string
  status?: ChangeStatus
  type?: ChangeType
  priority?: ChangePriority
  projectId?: number
  sort?: 'createdAt' | 'updatedAt' | 'priority'
  order?: 'asc' | 'desc'
}

/** 创建变更请求 */
export interface CreateChangeRequest {
  title: string
  description: string
  type: ChangeType
  priority: ChangePriority
  projectId: number
  reason?: string
  impactAnalysis: string
  rollbackPlan?: string
  testStrategy?: string
}

/** 审批变更请求 */
export interface ApproveChangeRequest {
  status: 'APPROVED' | 'REJECTED'
  comment?: string
}

/** 变更统计 */
export interface ChangeStatistics {
  total: number
  draft: number
  submitted: number
  underReview: number
  approved: number
  implementing: number
  implemented: number
  rejected: number
  closed: number
  cancelled: number
}
