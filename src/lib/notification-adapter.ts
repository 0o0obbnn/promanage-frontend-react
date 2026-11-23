import { NotificationType, NotificationPriority } from '@/types/notification'
import type { Notification, NotificationSettings, NotificationRule } from '@/types/notification'
import type { NotificationDto, NotificationSettingsDto, NotificationRuleDto } from '@/schemas/notification'

const NOTIFICATION_TYPE_VALUES: readonly NotificationType[] = Object.values(NotificationType)
const NOTIFICATION_PRIORITY_VALUES: readonly NotificationPriority[] = Object.values(NotificationPriority)

function isNotificationType(value: string): value is NotificationType {
  return NOTIFICATION_TYPE_VALUES.some((t) => t === value)
}

function isNotificationPriority(value: string): value is NotificationPriority {
  return NOTIFICATION_PRIORITY_VALUES.some((p) => p === value)
}

function toNotificationType(value: unknown): NotificationType {
  return typeof value === 'string' && isNotificationType(value) ? value : NotificationType.SYSTEM
}

function toNotificationPriority(value: unknown): NotificationPriority {
  return typeof value === 'string' && isNotificationPriority(value) ? value : NotificationPriority.NORMAL
}

export function adaptNotification(dto: NotificationDto): Notification {
  return {
    id: dto.id,
    type: toNotificationType(dto.type),
    priority: toNotificationPriority(dto.priority),
    title: dto.title,
    content: dto.content,
    isRead: dto.isRead ?? dto.is_read ?? false,
    relatedId: dto.relatedId ?? dto.related_id ?? undefined,
    relatedType: dto.relatedType ?? dto.related_type ?? undefined,
    link: dto.link ?? undefined,
    sender: dto.sender
      ? { id: dto.sender.id, name: dto.sender.name, avatar: dto.sender.avatar ?? undefined }
      : undefined,
    createdAt: dto.createdAt ?? dto.created_at ?? new Date().toISOString(),
    readAt: dto.readAt ?? dto.read_at ?? undefined
  }
}

export function adaptNotificationSettings(dto: NotificationSettingsDto): NotificationSettings {
  const types: { [key in NotificationType]?: boolean } = {}
  if (dto.types) {
    Object.entries(dto.types).forEach(([key, val]) => {
      if (isNotificationType(key)) {
        types[key] = val
      }
    })
  }
  return {
    emailEnabled: dto.emailEnabled ?? dto.email_enabled ?? false,
    pushEnabled: dto.pushEnabled ?? dto.push_enabled ?? false,
    types
  }
}

type RuleField = 'priority' | 'type' | 'projectName'
type RuleOperator = 'EQUALS' | 'CONTAINS'
const RULE_FIELDS: readonly RuleField[] = ['priority', 'type', 'projectName']
const RULE_OPERATORS: readonly RuleOperator[] = ['EQUALS', 'CONTAINS']

function isRuleField(value: string): value is RuleField {
  return RULE_FIELDS.some((f) => f === value)
}
function isRuleOperator(value: string): value is RuleOperator {
  return RULE_OPERATORS.some((o) => o === value)
}
function toRuleField(value: string): RuleField {
  return isRuleField(value) ? value : 'type'
}
function toRuleOperator(value: string): RuleOperator {
  return isRuleOperator(value) ? value : 'EQUALS'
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
      field: toRuleField(dto.trigger.field),
      operator: toRuleOperator(dto.trigger.operator),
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
