import { describe, it, expect } from 'vitest'
import { adaptNotification, adaptNotificationSettings, adaptNotificationRule } from '../notification-adapter'
import { NotificationType, NotificationPriority } from '@/types/notification'

describe('Notification Adapter', () => {
  it('should adapt notification DTO correctly', () => {
    const rawDto = {
      id: 42,
      type: 'TASK',
      priority: 'HIGH',
      title: 'New Task Assigned',
      content: 'You have been assigned to task #100',
      is_read: false,
      related_id: 100,
      related_type: 'Task',
      created_at: '2026-06-23T14:10:00Z',
      sender: {
        id: 5,
        name: 'Manager'
      }
    }
    const adapted = adaptNotification(rawDto)
    expect(adapted.id).toBe(42)
    expect(adapted.type).toBe(NotificationType.TASK)
    expect(adapted.priority).toBe(NotificationPriority.HIGH)
    expect(adapted.isRead).toBe(false)
    expect(adapted.relatedId).toBe(100)
    expect(adapted.createdAt).toBe('2026-06-23T14:10:00Z')
    expect(adapted.sender?.name).toBe('Manager')
  })

  it('should adapt notification settings correctly', () => {
    const rawDto = {
      email_enabled: true,
      push_enabled: false,
      types: {
        TASK: true,
        SYSTEM: false
      }
    }
    const adapted = adaptNotificationSettings(rawDto)
    expect(adapted.emailEnabled).toBe(true)
    expect(adapted.pushEnabled).toBe(false)
    expect(adapted.types.TASK).toBe(true)
    expect(adapted.types.SYSTEM).toBe(false)
  })

  it('should adapt notification rules correctly', () => {
    const rawDto = {
      id: 'rule-1',
      name: 'Task rule',
      enabled: true,
      channel: 'IN_APP',
      event_type: 'TASK_ASSIGNED'
    }
    const adapted = adaptNotificationRule(rawDto)
    expect(adapted.id).toBe('rule-1')
    expect(adapted.name).toBe('Task rule')
    expect(adapted.enabled).toBe(true)
    expect(adapted.channels).toContain('push')
  })
})
