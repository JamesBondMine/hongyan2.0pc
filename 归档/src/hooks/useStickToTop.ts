import { useCallback } from "react"

import type { Conversation } from "~/entities"
import { messages } from "~/services"
import { updateConversationDB } from "~/StateManager"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

/**
 * 返回用于设置置顶的函数
 *
 * @param conversation 会话详情
 * @returns 用于设置置顶的函数
 */
export const useStickToTop = (conversation: Conversation | undefined) => {
  const flashToast = useFlashToast()

  return useCallback(
    async (stickToToped: boolean) => {
      if (!conversation) {
        return
      }

      try {
        await messages.stickToTop(conversation, stickToToped)
        const conversationId = conversation.id

        updateConversationDB(conversationId, { pinnedTime: stickToToped ? Date.now() : 0 })

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [conversation, flashToast],
  )
}
