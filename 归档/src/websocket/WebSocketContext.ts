import { createContext } from "react"

import type { Message } from "~/entities"
import type { OnProgressFunction } from "~/services/api"

/**
 * WebSocket Context 接口
 */
export interface IWebSocketContext {
  // 当前用户是否已认证
  authenticated: boolean
  // 关闭连接
  close(): void
  // 入队发送文件消息
  enqueueSendFileMessage(message: Message, file: File, onProgress?: OnProgressFunction): void
}

/**
 * WebSocket 的 Context
 */
export const WebSocketContext = createContext<IWebSocketContext>({
  authenticated: false,
  close() {},
  enqueueSendFileMessage() {},
})
