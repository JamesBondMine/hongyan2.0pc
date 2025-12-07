import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import type { Conversation, User } from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import { users } from "~/services"
import { deleteUser, userModule } from "~/StateManager"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"
import { useDeleteConversation } from "./useDeleteConversation"

/**
 * 返回用于删除好友的函数
 *
 * @param user 将要被删除好友的用户
 * @returns 用于删除好友的函数
 */
export const useDeleteFriend = () => {
  const { t } = useTranslation()

  const flashToast = useFlashToast()

  const deleteConversation = useDeleteConversation()

  return useCallback(
    async (currentConversation?: Conversation, user?: User) => {
      if (!user) {
        return
      }

      try {
        await users.deleteFriend(String(user.id))
        userModule.dispatch(deleteUser(user.id))

        await deleteConversation({ type: CONVERSATION_TYPE.FRIEND, targetId: user.id })

        flashToast(t("已删除联系人"))
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
    },
    [flashToast, t, deleteConversation],
  )
}
