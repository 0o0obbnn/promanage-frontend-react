import { NotificationType, NotificationPriority } from '@/types/notification'
import type { Notification, NotificationSettings, NotificationRule } from '@/types/notification'
import type { NotificationDto, NotificationSettingsDto, NotificationRuleDto } from '@/schemas/notification'

export function adaptNotification(dto: NotificationDto): Notification {
  return {
    id: dto.id,
    type: (dto.type as NotificationType) || NotificationType.SYSTEM,
    priority: (dto.priority as NotificationPriority) || NotificationPriority.NORMAL,
    title: dto.title,
    content: dto.content,
    isRead: dto.isRead ?? dto.is_read ?? false,
    relatedId: dto.relatedId ?? dto.related_id ?? undefined,
    relatedType: dto.relatedType ?? dto.related_type ?? undefined,
    link: dto.link ?? undefined,
    sender: dto.sender ?? undefined,
    createdAt: dto.createdAt ?? dto.created_at ?? new Date().toISOString(),
    readAt: dto.readAt ?? dto.read_at ?? undefined
  }
}

export function adaptNotificationSettings(dto: NotificationSettingsDto): NotificationSettings {
  const types: Record<string, boolean> = {}
  if (dto.types) {
    Object.entries(dto.types).forEach(([key, val]) => {
      types[key] = val
    })
  }
  return {
    emailEnabled: dto.emailEnabled ?? dto.email_enabled ?? false,
    pushEnabled: dto.pushEnabled ?? dto.push_enabled ?? false,
    types: types as Record<NotificationType, boolean>
  }
}

export function adaptNotificationRule(dto: NotificationRuleDto): NotificationRule {
  const channelsMapped: Array<'email' | 'push' | 'desktop'> = []
  if (dto.channels) {
    dto.channels.forEach(ch => {
      if (ch === 'email' || ch === 'push' || ch === 'desktop') {
        channelsMapped.push(ch)
      }
    })
  }
  if (dto.channel && channelsMapped.length === 0) {
    if (dto.channel === 'IN_APP') channelsMapped.push('push')
    else if (dto.channel === 'EMAIL') channelsMapped.push('email')
  }
  
  return {
    id: String(dto.id),
    name: dto.name ?? dto.eventType ?? dto.event_type ?? '未命名规则',
    trigger: dto.trigger ? {
      field: dto.trigger.field as 'priority' | 'type' | 'projectName',
      operator: dto.trigger.operator as 'EQUALS' | 'CONTAINS',
      value: dto.trigger.value
    } : {
      field: 'type',
      operator: 'EQUALS',
      value: dto.eventType ?? dto.event_type ?? ''
    },
    channels: channelsMapped,
    enabled: dto.enabled
  }
}
