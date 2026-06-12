/**
 * Notification Service
 * Provides abstraction for user notifications, decoupling stores from UI components
 */
import { toast } from 'sonner'

export const NotificationType = {
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info'
} as const

export type NotificationType = typeof NotificationType[keyof typeof NotificationType]

export interface NotificationOptions {
  content: string
  duration?: number
}

export interface INotificationService {
  success(content: string, duration?: number): void
  error(content: string, duration?: number): void
  warning(content: string, duration?: number): void
  info(content: string, duration?: number): void
}

/**
 * Default implementation using sonner
 */
class SonnerNotificationService implements INotificationService {
  private showMessage(type: NotificationType, content: string, duration: number = 3): void {
    const options = { duration: duration * 1000 }
    const toastFn = toast[type] || toast
    toastFn(content, options)
  }

  success(content: string, duration?: number): void {
    this.showMessage(NotificationType.SUCCESS, content, duration)
  }

  error(content: string, duration?: number): void {
    this.showMessage(NotificationType.ERROR, content, duration)
  }

  warning(content: string, duration?: number): void {
    this.showMessage(NotificationType.WARNING, content, duration)
  }

  info(content: string, duration?: number): void {
    this.showMessage(NotificationType.INFO, content, duration)
  }
}

/**
 * Silent implementation for testing or headless environments
 */
class SilentNotificationService implements INotificationService {
  success(content: string, _duration?: number): void {
    console.log(`[SUCCESS] ${content}`)
  }

  error(content: string, _duration?: number): void {
    console.error(`[ERROR] ${content}`)
  }

  warning(content: string, _duration?: number): void {
    console.warn(`[WARNING] ${content}`)
  }

  info(content: string, _duration?: number): void {
    console.log(`[INFO] ${content}`)
  }
}

/**
 * Global notification service instance
 */
let notificationService: INotificationService = new SonnerNotificationService()

/**
 * Set the notification service implementation
 * Useful for testing or custom implementations
 */
export function setNotificationService(service: INotificationService): void {
  notificationService = service
}

/**
 * Get the current notification service
 */
export function getNotificationService(): INotificationService {
  return notificationService
}

/**
 * Convenience functions for showing notifications
 */
export const notification = {
  success: (content: string, duration?: number) => notificationService.success(content, duration),
  error: (content: string, duration?: number) => notificationService.error(content, duration),
  warning: (content: string, duration?: number) => notificationService.warning(content, duration),
  info: (content: string, duration?: number) => notificationService.info(content, duration)
}

/**
 * Enable silent mode (useful for testing)
 */
export function enableSilentMode(): void {
  setNotificationService(new SilentNotificationService())
}

/**
 * Reset to default implementation
 */
export function resetToDefault(): void {
  setNotificationService(new SonnerNotificationService())
}
