import { z } from 'zod'

export const InboxItemSchema = z.object({
  id: z.number(),
  type: z.enum(['TASK', 'APPROVAL', 'MENTION', 'CHANGE', 'NOTIFICATION']),
  title: z.string(),
  status: z.enum(['PENDING', 'PROCESSING', 'DONE', 'ARCHIVED']),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  dueAt: z.string().optional().nullable(),
  entityType: z.string(),
  entityId: z.string(),
  entityUrl: z.string(),
  traceId: z.string().optional().nullable(),
  createdAt: z.string()
})

export const ApprovalItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  riskLevel: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  sourceType: z.string(),
  sourceId: z.string(),
  assigneeName: z.string().optional().nullable(),
  createdAt: z.string()
})
