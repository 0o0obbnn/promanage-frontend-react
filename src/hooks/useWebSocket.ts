import { useEffect, useRef } from 'react'
import type { WebSocketClient } from '@/utils/websocket-client'
import { WebSocketMessageType, type WebSocketMessage } from '@/types/websocket'

export const useWebSocket = <T = unknown>(
  client: WebSocketClient | null,
  type: WebSocketMessageType,
  onMessage: (message: WebSocketMessage<T>) => void
) => {
  const handlerRef = useRef(onMessage)
  handlerRef.current = onMessage

  useEffect(() => {
    if (!client) return

    const listener = (message: WebSocketMessage<unknown>) => {
      // 消费者声明 T;WebSocket 负载运行时为 unknown,此处按 T 解释,无法静态收窄。
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      handlerRef.current(message as WebSocketMessage<T>)
    }

    client.on(type, listener)
    return () => {
      client.off(type, listener)
    }
  }, [client, type])
}
