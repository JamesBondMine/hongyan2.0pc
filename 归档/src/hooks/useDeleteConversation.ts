import { useCallback } from "react"

import { dialogs } from "~/services"
import { conversationModule, deleteConversation, getCurrentConversationId } from "~/StateManager"
import { makeConversationKey } from "~/utils/conversations"
import { isShowErrorMessage } from "~/utils/service"
import type { DeleteConversationParams } from "~/utils/types"

import { useFlashToast } from "./toasts"
import { useSwitchConversation } from "./useSwitchConversation"

/**
 * 返回用于删除会话的函数
 *
 * @returns 用于删除会话的函数
 */
export const useDeleteConversation = () => {
  const flashToast = useFlashToast()
  const switchConversation = useSwitchConversation()

  return useCallback(
    async (params: DeleteConversationParams | undefined) => {
      if (!params) {
        return
      }

      const currentConversationId = getCurrentConversationId()
      const { type, targetId } = params

      const key = makeConversationKey(type, targetId)

      try {
        await dialogs.deleteConversation({ type, targetId })

        // 从状态中删除对应会话，不删除数据库中的会话信息
        conversationModule.dispatch(deleteConversation(key))

        // 只有删除的是当前会话的时候才展示 “暂无聊天” 界面
        if (key === currentConversationId) {
          switchConversation(undefined)
        }

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [flashToast, switchConversation],
  )
}
