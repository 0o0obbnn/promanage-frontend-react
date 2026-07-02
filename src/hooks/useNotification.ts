import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { toast } from 'sonner'
import * as notificationApi from '@/api/modules/notification'
import type { Notification, NotificationQueryParams, UnreadCount, NotificationSettings, NotificationRule, NotificationType } from '@/types/notification'
import { NotificationType as NotificationTypeEnum } from '@/types/notification'
import {
  NotificationDtoSchema,
  UnreadCountDtoSchema,
  NotificationSettingsDtoSchema,
  NotificationRuleDtoSchema
} from '@/schemas/notification'
import {
  adaptNotification,
  adaptNotificationSettings,
  adaptNotificationRule
} from '@/lib/notification-adapter'
import { PageResultSchema } from '@/lib/pagination'
import type { PageResult } from '@/types/global'

const NOTIFICATION_TYPE_VALUES: readonly NotificationType[] = Object.values(NotificationTypeEnum)

export function useNotifications(params?: NotificationQueryParams, enabled = true) {
  return useQuery({
    queryKey: ['notifications', params],
    queryFn: async (): Promise<PageResult<Notification>> => {
      const raw = await notificationApi.getNotifications(params)
      const parsed = PageResultSchema(NotificationDtoSchema).parse(raw)
      return {
        ...parsed,
        list: parsed.list.map(adaptNotification)
      }
    },
    enabled,
    placeholderData: (prev) => prev
  })
}

export function useNotificationUnreadCount(enabled = true) {
  return useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: async (): Promise<UnreadCount> => {
      const raw = await notificationApi.getUnreadCount()
      const parsed = UnreadCountDtoSchema.parse(raw)
      
      const byType: { [key in NotificationType]?: number } = {}
      if (parsed.byType) {
        Object.entries(parsed.byType).forEach(([k, v]) => {
          const matched = NOTIFICATION_TYPE_VALUES.find((t) => t === k)
          if (matched) {
            byType[matched] = v
          }
        })
      }

      return {
        total: parsed.total,
        byType
      }
    },
    enabled,
    refetchInterval: 10000 // Poll unread count every 10s
  })
}

export function useMarkNotificationAsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => notificationApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] })
    }
  })
}

export function useMarkAllNotificationsAsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] })
      toast.success('已标记所有通知为已读')
    }
  })
}

export function useDeleteNotification() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => notificationApi.deleteNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] })
      toast.success('通知已删除')
    }
  })
}

export function useClearReadNotifications() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => notificationApi.clearReadNotifications(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      toast.success('已清空所有已读通知')
    }
  })
}

export function useNotificationSettings() {
  return useQuery({
    queryKey: ['notifications', 'settings'],
    queryFn: async (): Promise<NotificationSettings> => {
      const raw = await notificationApi.getNotificationSettings()
      const parsed = NotificationSettingsDtoSchema.parse(raw)
      return adaptNotificationSettings(parsed)
    }
  })
}

export function useUpdateNotificationSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (settings: Partial<NotificationSettings>) => {
      // Map to snake_case if backend requires it
      const payload: Record<string, unknown> = {}
      if (settings.emailEnabled !== undefined) payload.email_enabled = settings.emailEnabled
      if (settings.pushEnabled !== undefined) payload.push_enabled = settings.pushEnabled
      if (settings.types !== undefined) payload.types = settings.types
      return notificationApi.updateNotificationSettings(payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', 'settings'] })
      toast.success('通知设置已更新')
    }
  })
}

export function useNotificationRules() {
  return useQuery({
    queryKey: ['notifications', 'rules'],
    queryFn: async (): Promise<NotificationRule[]> => {
      const raw = await notificationApi.getNotificationRules()
      const parsed = z.array(NotificationRuleDtoSchema).parse(raw)
      return parsed.map(adaptNotificationRule)
    }
  })
}
