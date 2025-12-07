import { useCallback } from "react"

import { buildConversationId, Message, MessageBase } from "~/entities"
import type { CONVERSATION_TYPE, MessageObject } from "~/proto"
import { session } from "~/session"
import { EntityId, generateId } from "~/utils"

// TODO: 移动到 utils
/**
 * 返回用于创建消息 entity 的函数
 *
 * @returns 用于创建消息 entity 的函数
 */
export const useCreateMessage = () => {
  return useCallback(
    (
      conversationType: CONVERSATION_TYPE,
      targetId: EntityId,
      messageObject: MessageObject,
      referenceId?: EntityId,
      blockListOnTime?: boolean,
    ): Message => {
      // 获取当前用户
      const conversationId = buildConversationId(conversationType, targetId)
      const queueId: EntityId = `${conversationId}-queue-${generateId()}`
      // 与服务器时间同步
      const time = new Date().getTime() + Number(localStorage.getItem("DifferenceTime") as string)
      const messageBase: MessageBase = {
        id: queueId,
        conversationId,
        targetId,
        fromUserId: session.userId,
        timestamp: time,
        referenceId,
        conversationType,
        blockListOnTime,
        readStatus: undefined,
        senderName: session.nickname || session.username,
        senderAvatar: session.avatar,
      }

      return { ...messageObject, ...messageBase }
    },
    [],
  )
}
