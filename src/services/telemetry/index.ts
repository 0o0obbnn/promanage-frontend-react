import { EventName, type TelemetryEvent } from './events'
import { SecureStorage } from '@/utils/storage'
export { EventName, type TelemetryEvent } from './events'

const BATCH_SIZE = 50
const FLUSH_INTERVAL_MS = 10_000

class Telemetry {
  private queue: TelemetryEvent[] = []
  private timer: ReturnType<typeof setInterval> | null = null
  private endpoint = '/api/v1/events/batch'

  init(opts?: { endpoint?: string }) {
    if (opts?.endpoint) {
      this.endpoint = opts.endpoint
    }
    if (this.timer) {
      clearInterval(this.timer)
    }
    this.timer = setInterval(() => this.flush(), FLUSH_INTERVAL_MS)
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => this.flush())
    }
  }

  track(eventName: EventName | string, properties: Record<string, unknown> = {}) {
    this.queue.push({
      event_name: eventName,
      properties,
      occurred_at: new Date().toISOString()
    })
    if (this.queue.length >= BATCH_SIZE) {
      this.flush()
    }
  }

  async flush(): Promise<void> {
    if (this.queue.length === 0) return
    const batch = this.queue.splice(0, this.queue.length)
    const token = SecureStorage.getItem('token', false)
    if (!token) {
      return
    }
    const payload = {
      source: 'web',
      events: batch.map((event) => ({
        eventName: event.event_name,
        properties: event.properties
      }))
    }
    try {
      await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload),
        credentials: 'include',
        keepalive: true
      })
    } catch {
      if (import.meta.env.DEV) {
         
        console.warn('[telemetry] flush failed, dropped', batch.length, 'events')
      }
    }
  }

  queueSize() {
    return this.queue.length
  }

  reset() {
    this.queue = []
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }
}

export const telemetry = new Telemetry()
