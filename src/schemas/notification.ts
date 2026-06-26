import { z } from 'zod'
import { NotificationType, NotificationPriority } from '@/types/notification'

/**
 * 站内通知 DTO 校验 Schema
 */
export const NotificationDtoSchema = z.object({
  id: z.number(),
  type: z.union([z.nativeEnum(NotificationType), z.string()]),
  priority: z.union([z.nativeEnum(NotificationPriority), z.string()]).nullable().optional(),
  title: z.string(),
  content: z.string(),
  isRead: z.boolean().nullable().optional(),
  is_read: z.boolean().nullable().optional(),
  relatedId: z.number().nullable().optional(),
  related_id: z.number().nullable().optional(),
  relatedType: z.string().nullable().optional(),
  related_type: z.string().nullable().optional(),
  link: z.string().nullable().optional(),
  sender: z.object({
    id: z.number(),
    name: z.string(),
    avatar: z.string().nullable().optional()
  }).nullable().optional(),
  createdAt: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  readAt: z.string().nullable().optional(),
  read_at: z.string().nullable().optional()
})

export type NotificationDto = z.infer<typeof NotificationDtoSchema>

/**
 * 通知未读数 DTO 校验 Schema
 */
export const UnreadCountDtoSchema = z.union([
  z.number().transform(val => ({ total: val, byType: {} })),
  z.object({
    total: z.number(),
    byType: z.record(z.string(), z.number()).optional().default({})
  })
])

export type UnreadCountDto = z.infer<typeof UnreadCountDtoSchema>

/**
 * 通知设置 DTO 校验 Schema
 */
export const NotificationSettingsDtoSchema = z.object({
  emailEnabled: z.boolean().nullable().optional(),
  email_enabled: z.boolean().nullable().optional(),
  pushEnabled: z.boolean().nullable().optional(),
  push_enabled: z.boolean().nullable().optional(),
  types: z.record(z.string(), z.boolean()).optional().default({})
})

export type NotificationSettingsDto = z.infer<typeof NotificationSettingsDtoSchema>

/**
 * 通知过滤与转发规则 DTO 校验 Schema
 */
export const NotificationRuleDtoSchema = z.object({
  id: z.union([z.string(), z.number()]),
  name: z.string().nullable().optional(),
  trigger: z.object({
    field: z.string(),
    operator: z.string(),
    value: z.string()
  }).nullable().optional(),
  channels: z.array(z.string()).nullable().optional(),
  enabled: z.boolean(),
  // 兼容后端特有字段
  event_type: z.string().nullable().optional(),
  eventType: z.string().nullable().optional(),
  channel: z.string().nullable().optional(),
  digest_mode: z.boolean().nullable().optional(),
  digestMode: z.boolean().nullable().optional(),
  digest_window_minutes: z.number().nullable().optional(),
  digestWindowMinutes: z.number().nullable().optional()
})

export type NotificationRuleDto = z.infer<typeof NotificationRuleDtoSchema>
