import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import type { User } from "~/entities"
import { users } from "~/services"
import { updateBlockedUser, userModule } from "~/StateManager"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"
import { useUnsetFriendProfileDialog } from "./users"

/**
 * 返回用于拉黑好友的函数
 *
 * @param user 将要被拉黑的用户
 * @returns 用户拉黑好友的函数
 */
export const useBlockFriend = (user: User | undefined) => {
  const { t } = useTranslation()
  const unsetFriendProfileDialog = useUnsetFriendProfileDialog()
  const flashToast = useFlashToast()

  return useCallback(async () => {
    if (!user) {
      return
    }

    try {
      await users.addOrRemoveFromBlockList(user.id, true)

      userModule.dispatch(updateBlockedUser({ id: user.id, user, blocked: true }))
      // await fetchBlockListFriends()

      unsetFriendProfileDialog()
      flashToast(t("已加入黑名单"))

      return true
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      return false
    }
  }, [t, user, unsetFriendProfileDialog, flashToast])
}
