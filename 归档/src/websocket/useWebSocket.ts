import { useContext } from "react"

import { WebSocketContext } from "./WebSocketContext"

/**
 * 返回 WebSocket Context
 *
 * @returns WebSocket Context
 */
export const useWebSocket = () => useContext(WebSocketContext)
