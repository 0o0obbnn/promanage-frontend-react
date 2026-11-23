import { z } from 'zod'

/**
 * Change status enum schemas
 */
export const ChangeStatusSchema = z.enum([
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'IMPLEMENTING',
  'IMPLEMENTED',
  'REJECTED',
  'CLOSED',
  'CANCELLED',
])
export type ChangeStatusType = z.infer<typeof ChangeStatusSchema>

/**
 * Change type enum schemas
 */
export const ChangeTypeSchema = z.enum([
  'FEATURE',
  'BUGFIX',
  'OPTIMIZATION',
  'REFACTOR',
  'CONFIG',
  'OTHER',
])
export type ChangeTypeType = z.infer<typeof ChangeTypeSchema>

/**
 * Change priority enum schemas
 */
export const ChangePrioritySchema = z.enum([
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
])
export type ChangePriorityType = z.infer<typeof ChangePrioritySchema>

/**
 * Approval status enum schemas
 */
export const ApprovalStatusSchema = z.enum([
  'PENDING',
  'APPROVED',
  'REJECTED',
])
export type ApprovalStatusType = z.infer<typeof ApprovalStatusSchema>

/**
 * Change Impact DTO Schema
 */
export const ChangeImpactDtoSchema = z.object({
  impactAnalysis: z.string().nullable().optional(),
  impact_analysis: z.string().nullable().optional(),
  rollbackPlan: z.string().nullable().optional(),
  rollback_plan: z.string().nullable().optional(),
  testStrategy: z.string().nullable().optional(),
  test_strategy: z.string().nullable().optional(),
})

export type ChangeImpactDto = z.infer<typeof ChangeImpactDtoSchema>

/**
 * Change Approval DTO Schema (raw backend response structure)
 */
export const ChangeApprovalDtoSchema = z.object({
  id: z.number(),
  changeId: z.number().optional(),
  change_id: z.number().optional(),
  changeRequestId: z.number().optional(),
  change_request_id: z.number().optional(),
  approverId: z.number().optional(),
  approver_id: z.number().optional(),
  approverName: z.string().nullable().optional(),
  approver_name: z.string().nullable().optional(),
  approverAvatar: z.string().nullable().optional(),
  approver_avatar: z.string().nullable().optional(),
  status: z.union([z.number().int(), z.string()]).nullable().optional(), // 兼容仅带 approval_status 的旧 snake 载荷
  approval_status: z.union([z.number().int(), z.string()]).optional(),
  comment: z.string().nullable().optional(),
  approval_comment: z.string().nullable().optional(),
  approvedAt: z.string().nullable().optional(),
  approved_at: z.string().nullable().optional(),
  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
  create_time: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  updateTime: z.string().nullable().optional(),
  update_time: z.string().nullable().optional(),
})

export type ChangeApprovalDto = z.infer<typeof ChangeApprovalDtoSchema>

/**
 * Change Request DTO Schema (raw backend response structure)
 */
export const ChangeRequestDtoSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  changeType: z.string().nullable().optional(),
  change_type: z.string().nullable().optional(),
  status: z.union([z.number().int(), z.string()]),
  priority: z.union([z.number().int(), z.string()]).nullable().optional(),
  reason: z.string().nullable().optional(),
  requesterId: z.number().nullable().optional(),
  requester_id: z.number().nullable().optional(),
  requesterName: z.string().nullable().optional(),
  requester_name: z.string().nullable().optional(),
  requesterAvatar: z.string().nullable().optional(),
  requester_avatar: z.string().nullable().optional(),
  reviewerId: z.number().nullable().optional(),
  reviewer_id: z.number().nullable().optional(),
  reviewerName: z.string().nullable().optional(),
  reviewer_name: z.string().nullable().optional(),
  approvedBy: z.number().nullable().optional(),
  approved_by: z.number().nullable().optional(),
  projectId: z.number().nullable().optional(),
  project_id: z.number().nullable().optional(),
  projectName: z.string().nullable().optional(),
  project_name: z.string().nullable().optional(),
  rejectionReason: z.string().nullable().optional(),
  rejection_reason: z.string().nullable().optional(),
  rejectedAt: z.string().nullable().optional(),
  rejected_at: z.string().nullable().optional(),
  estimatedEffortHours: z.number().nullable().optional(),
  estimated_effort_hours: z.number().nullable().optional(),
  actualEffortHours: z.number().nullable().optional(),
  actual_effort_hours: z.number().nullable().optional(),
  impact: ChangeImpactDtoSchema.nullable().optional(),
  impact_analysis: z.string().nullable().optional(),
  impactAnalysis: z.string().nullable().optional(),
  rollbackPlan: z.string().nullable().optional(),
  rollback_plan: z.string().nullable().optional(),
  testStrategy: z.string().nullable().optional(),
  test_strategy: z.string().nullable().optional(),
  approvals: z.array(ChangeApprovalDtoSchema).nullable().optional(),
  completedAt: z.string().nullable().optional(),
  completed_at: z.string().nullable().optional(),
  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  createTime: z.string().nullable().optional(),
  create_time: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
  updateTime: z.string().nullable().optional(),
  update_time: z.string().nullable().optional(),
})

export type ChangeRequestDto = z.infer<typeof ChangeRequestDtoSchema>

/**
 * Change Statistics DTO Schema
 */
export const ChangeStatisticsDtoSchema = z.object({
  total: z.number().nullable().optional(),
  draft: z.number().nullable().optional(),
  submitted: z.number().nullable().optional(),
  pending: z.number().nullable().optional(), // BE alias for submitted
  underReview: z.number().nullable().optional(),
  under_review: z.number().nullable().optional(),
  reviewing: z.number().nullable().optional(), // BE alias for underReview
  approved: z.number().nullable().optional(),
  implementing: z.number().nullable().optional(),
  implemented: z.number().nullable().optional(),
  completed: z.number().nullable().optional(), // BE alias for implemented
  rejected: z.number().nullable().optional(),
  closed: z.number().nullable().optional(),
  cancelled: z.number().nullable().optional(),
})

export type ChangeStatisticsDto = z.infer<typeof ChangeStatisticsDtoSchema>
