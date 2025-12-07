import { useCallback } from "react"

import type { Conversation } from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import { messages } from "~/services"
import { groupModule, updateConversationDB, updateGroup, updateUser, userModule } from "~/StateManager"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

/**
 * 返回用于设置免打扰的函数
 *
 * @param conversation 会话详情
 * @returns 用于设置免打扰的函数
 */
export const useDoNotDisturb = (conversation: Conversation | undefined) => {
  const flashToast = useFlashToast()

  return useCallback(
    async (doNotDisturbed: boolean) => {
      if (!conversation) {
        return
      }

      const { targetId } = conversation
      try {
        await messages.doNotDisturb(conversation, doNotDisturbed)

        updateConversationDB(conversation.id, { doNotDisturbed: doNotDisturbed })

        if (conversation.type === CONVERSATION_TYPE.FRIEND) {
          userModule.dispatch(updateUser(targetId, { doNotDisturbed: doNotDisturbed }))
        } else {
          groupModule.dispatch(updateGroup(targetId, { doNotDisturbed: doNotDisturbed }))
        }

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
