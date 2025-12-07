import { useCallback } from "react"

import type { User } from "~/entities"
import { invitations } from "~/services"
import { updateInvitationsUpdateTime } from "~/StateManager"
import { updateManyInvitations } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { useFetchInvitations } from "./invitations"
import { useFlashToast } from "./toasts"
import { useFetchFriends, useUnsetAcceptInvitationDialog } from "./users"

/**
 * 返回用于接受好友邀请的函数
 *
 * @param user 好友邀请发来的用户
 * @returns 用于接受好友邀请的函数
 */
export const useAcceptInvitation = (user: User | undefined) => {
  const fetchFriends = useFetchFriends()
  const fetchInvitations = useFetchInvitations()
  const unsetAcceptInvitationDialog = useUnsetAcceptInvitationDialog()
  const flashToast = useFlashToast()

  return useCallback(
    async (hashKey?: string) => {
      if (!user || !hashKey) return

      try {
        await invitations.acceptInvitation(String(user.id))
        // 增量更新数据
        await Promise.all([fetchInvitations(), fetchFriends()])
        // 更新本地数据
        await updateManyInvitations([{ hashKey, beStatus: 1 }])
        // 触发数据变更
        updateInvitationsUpdateTime(String(Date.now()))
        unsetAcceptInvitationDialog()
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
    },
    [user, fetchInvitations, fetchFriends, unsetAcceptInvitationDialog, flashToast],
  )
}
