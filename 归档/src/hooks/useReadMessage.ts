import { debounce } from "lodash"
import { useCallback, useMemo } from "react"

import type { Message } from "~/entities"
import { messages } from "~/services"
import { messagesModule, updateMessage } from "~/StateManager"
import { getConversationMessageDatabase, getMessagesDatabase } from "~/thunks"

// 用于防抖操作的时间延迟
const DEBOUNCE_DELAY = 500

/**
 * 返回用于发送消息已读回执的函数
 *
 * @returns 用于发送消息已读回执的函数
 */
export const useReadMessage = () => {
  const dispatchReadMessage = useMemo(
    () =>
      debounce(async (message: Message) => {
        try {
          messages.readMessage(message)

          const { id, conversationId } = message

          messagesModule.dispatch(updateMessage({ id, conversationId, properties: { ...message, inComingRead: true } }))

          void getConversationMessageDatabase()?.updateOne({
            id: conversationId,
            changes: { [id]: { ...message, inComingRead: true } },
          })
          // 更新消息数据库
          void getMessagesDatabase()?.updateOne({ id, changes: { ...message, inComingRead: true } })
        } catch {
          // 忽略错误
        }
      }, DEBOUNCE_DELAY),
    [],
  )

  return useCallback(
    (message: Message) => {
      void dispatchReadMessage(message)
    },
    [dispatchReadMessage],
  )
}
