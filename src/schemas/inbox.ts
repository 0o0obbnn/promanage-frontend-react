import { z } from 'zod'

// 后端可空字段 nullable → 域模型 undefined（null 与 undefined 统一，消费方按可选处理）
const nullableString = z.string().optional().nullable().transform((v) => v ?? undefined)

export const InboxItemSchema = z.object({
  id: z.number(),
  type: z.enum(['TASK', 'APPROVAL', 'MENTION', 'CHANGE', 'NOTIFICATION']),
  title: z.string(),
  status: z.enum(['PENDING', 'PROCESSING', 'DONE', 'ARCHIVED']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  dueAt: nullableString,
  entityType: z.string(),
  entityId: z.string(),
  entityUrl: z.string(),
  traceId: nullableString,
  createdAt: z.string()
})

export const ApprovalItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  riskLevel: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  sourceType: z.string(),
  sourceId: z.string(),
  assigneeName: nullableString,
  createdAt: z.string()
})
