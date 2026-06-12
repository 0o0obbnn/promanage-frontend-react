import type {
  ChangeStatus,
  ChangeType,
  ChangePriority,
  ApprovalStatus,
  ChangeApproval,
  ChangeRequest,
  ChangeStatistics
} from '@/types/change'

import type {
  ChangeRequestDto,
  ChangeApprovalDto,
  ChangeStatisticsDto
} from '@/schemas/change'

/**
 * Mapping tables for status, priority and approval status integer codes to strings
 */
export const STATUS_INT_TO_STRING: Record<number, ChangeStatus> = {
  0: 'DRAFT',
  1: 'SUBMITTED',
  2: 'UNDER_REVIEW',
  3: 'APPROVED',
  4: 'IMPLEMENTING',
  5: 'IMPLEMENTED',
  6: 'REJECTED',
  7: 'CLOSED',
  8: 'CANCELLED',
}

export const PRIORITY_INT_TO_STRING: Record<number, ChangePriority> = {
  0: 'LOW',
  1: 'MEDIUM',
  2: 'HIGH',
  3: 'CRITICAL',
}

export const APPROVAL_INT_TO_STRING: Record<number, ApprovalStatus> = {
  0: 'PENDING',
  1: 'APPROVED',
  2: 'REJECTED',
}

/**
 * Maps backend status to domain ChangeStatus
 */
export function mapChangeStatusToDomain(status: number | string | null | undefined): ChangeStatus {
  if (status === null || status === undefined) return 'DRAFT'
  if (typeof status === 'string') {
    const s = status.toUpperCase()
    if (s === 'DRAFT') return 'DRAFT'
    if (s === 'SUBMITTED') return 'SUBMITTED'
    if (s === 'UNDER_REVIEW') return 'UNDER_REVIEW'
    if (s === 'APPROVED') return 'APPROVED'
    if (s === 'IMPLEMENTING') return 'IMPLEMENTING'
    if (s === 'IMPLEMENTED') return 'IMPLEMENTED'
    if (s === 'REJECTED') return 'REJECTED'
    if (s === 'CLOSED') return 'CLOSED'
    if (s === 'CANCELLED') return 'CANCELLED'

    const parsed = parseInt(status, 10)
    if (isNaN(parsed)) return 'DRAFT'
    status = parsed
  }
  
  return STATUS_INT_TO_STRING[status] || 'DRAFT'
}

/**
 * Maps domain ChangeStatus to backend integer status code
 */
export function mapChangeStatusToWire(status: ChangeStatus): number {
  switch (status) {
    case 'DRAFT': return 0
    case 'SUBMITTED': return 1
    case 'UNDER_REVIEW': return 2
    case 'APPROVED': return 3
    case 'IMPLEMENTING': return 4
    case 'IMPLEMENTED': return 5
    case 'REJECTED': return 6
    case 'CLOSED': return 7
    case 'CANCELLED': return 8
  }
}

/**
 * Maps backend priority to domain ChangePriority
 */
export function mapChangePriorityToDomain(priority: number | string | null | undefined): ChangePriority {
  if (priority === null || priority === undefined) return 'MEDIUM'
  if (typeof priority === 'string') {
    const p = priority.toUpperCase()
    if (p === 'LOW') return 'LOW'
    if (p === 'MEDIUM') return 'MEDIUM'
    if (p === 'HIGH') return 'HIGH'
    if (p === 'CRITICAL') return 'CRITICAL'

    const parsed = parseInt(priority, 10)
    if (isNaN(parsed)) return 'MEDIUM'
    priority = parsed
  }
  
  return PRIORITY_INT_TO_STRING[priority] || 'MEDIUM'
}

/**
 * Maps domain ChangePriority to backend integer priority code
 */
export function mapChangePriorityToWire(priority: ChangePriority): number {
  switch (priority) {
    case 'LOW': return 0
    case 'MEDIUM': return 1
    case 'HIGH': return 2
    case 'CRITICAL': return 3
  }
}

/**
 * Maps backend approval status to domain ApprovalStatus
 */
export function mapApprovalStatusToDomain(status: number | string | null | undefined): ApprovalStatus {
  if (status === null || status === undefined) return 'PENDING'
  if (typeof status === 'string') {
    const s = status.toUpperCase()
    if (s === 'PENDING') return 'PENDING'
    if (s === 'APPROVED') return 'APPROVED'
    if (s === 'REJECTED') return 'REJECTED'

    const parsed = parseInt(status, 10)
    if (isNaN(parsed)) return 'PENDING'
    status = parsed
  }
  
  return APPROVAL_INT_TO_STRING[status] || 'PENDING'
}

/**
 * Maps backend string change type to domain ChangeType
 */
export function mapChangeTypeToDomain(type: string | null | undefined): ChangeType {
  if (!type) return 'OTHER'
  const t = type.toUpperCase()
  if (t === 'FEATURE') return 'FEATURE'
  if (t === 'BUGFIX') return 'BUGFIX'
  if (t === 'OPTIMIZATION') return 'OPTIMIZATION'
  if (t === 'REFACTOR') return 'REFACTOR'
  if (t === 'CONFIG') return 'CONFIG'
  if (t === 'OTHER') return 'OTHER'
  return 'OTHER'
}

/**
 * Maps raw backend change approval DTO to domain ChangeApproval
 */
export function adaptChangeApproval(dto: ChangeApprovalDto): ChangeApproval {
  const changeId = dto.changeId ?? dto.change_id ?? dto.changeRequestId ?? dto.change_request_id ?? 0
  const statusVal = dto.status !== undefined ? dto.status : dto.approval_status
  
  return {
    id: dto.id,
    changeId,
    approverId: dto.approverId ?? dto.approver_id ?? 0,
    approverName: dto.approverName ?? dto.approver_name ?? '',
    approverAvatar: dto.approverAvatar ?? dto.approver_avatar ?? undefined,
    status: mapApprovalStatusToDomain(statusVal),
    comment: dto.comment ?? dto.approval_comment ?? undefined,
    approvedAt: dto.approvedAt ?? dto.approved_at ?? undefined,
    createdAt: dto.createdAt ?? dto.created_at ?? dto.createTime ?? dto.create_time ?? '',
    updatedAt: dto.updatedAt ?? dto.updated_at ?? dto.updateTime ?? dto.update_time ?? '',
  }
}

/**
 * Maps raw backend change request DTO to domain ChangeRequest
 */
export function adaptChangeRequest(dto: ChangeRequestDto): ChangeRequest {
  const type = mapChangeTypeToDomain(dto.type ?? dto.changeType ?? dto.change_type)
  const status = mapChangeStatusToDomain(dto.status)
  const priority = mapChangePriorityToDomain(dto.priority)
  
  // Extract impact fields cleanly from either the nested object or root DTO keys
  const impactAnalysis = dto.impact?.impactAnalysis ?? dto.impact?.impact_analysis ?? dto.impactAnalysis ?? dto.impact_analysis ?? ''
  const rollbackPlan = dto.impact?.rollbackPlan ?? dto.impact?.rollback_plan ?? dto.rollbackPlan ?? dto.rollback_plan ?? undefined
  const testStrategy = dto.impact?.testStrategy ?? dto.impact?.test_strategy ?? dto.testStrategy ?? dto.test_strategy ?? undefined
  
  return {
    id: dto.id,
    title: dto.title,
    description: dto.description || '',
    type,
    status,
    priority,
    reason: dto.reason || undefined,
    requesterId: dto.requesterId ?? dto.requester_id ?? 0,
    requesterName: dto.requesterName ?? dto.requester_name ?? '',
    requesterAvatar: dto.requesterAvatar ?? dto.requester_avatar ?? undefined,
    reviewerId: dto.reviewerId ?? dto.reviewer_id ?? undefined,
    reviewerName: dto.reviewerName ?? dto.reviewer_name ?? undefined,
    approvedBy: dto.approvedBy ?? dto.approved_by ?? undefined,
    projectId: dto.projectId ?? dto.project_id ?? 0,
    projectName: dto.projectName ?? dto.project_name ?? '',
    rejectionReason: dto.rejectionReason ?? dto.rejection_reason ?? undefined,
    rejectedAt: dto.rejectedAt ?? dto.rejected_at ?? undefined,
    estimatedEffortHours: dto.estimatedEffortHours ?? dto.estimated_effort_hours ?? undefined,
    actualEffortHours: dto.actualEffortHours ?? dto.actual_effort_hours ?? undefined,
    completedAt: dto.completedAt ?? dto.completed_at ?? undefined,
    createdAt: dto.createdAt ?? dto.created_at ?? dto.createTime ?? dto.create_time ?? '',
    updatedAt: dto.updatedAt ?? dto.updated_at ?? dto.updateTime ?? dto.update_time ?? '',
    approvals: dto.approvals ? dto.approvals.map(adaptChangeApproval) : [],
    impact: {
      impactAnalysis,
      rollbackPlan,
      testStrategy,
    },
  }
}

/**
 * Maps raw backend change statistics DTO to domain ChangeStatistics
 */
export function adaptChangeStatistics(dto: ChangeStatisticsDto): ChangeStatistics {
  const draft = dto.draft ?? 0
  const submitted = dto.submitted ?? dto.pending ?? 0
  const underReview = dto.underReview ?? dto.under_review ?? dto.reviewing ?? 0
  const approved = dto.approved ?? 0
  const implementing = dto.implementing ?? 0
  const implemented = dto.implemented ?? dto.completed ?? 0
  const rejected = dto.rejected ?? 0
  const closed = dto.closed ?? 0
  const cancelled = dto.cancelled ?? 0
  
  return {
    total: dto.total ?? (draft + submitted + underReview + approved + implementing + implemented + rejected + closed + cancelled),
    draft,
    submitted,
    underReview,
    approved,
    implementing,
    implemented,
    rejected,
    closed,
    cancelled,
  }
}
