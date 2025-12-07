import { useCallback } from "react"

import type { Invitation } from "~/entities"
import { updateInvitationsUpdateTime } from "~/StateManager"
import { deleteOneInvitation } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { useFetchInvitations } from "./invitations"
import { useFlashToast } from "./toasts"

/**
 * 返回用于删除好友邀请的函数
 *
 * @param user 将要被删除好友邀请的用户
 * @returns 用于删除好友邀请的函数
 */
export const useDeleteInvitation = (invitation: Invitation) => {
  const flashToast = useFlashToast()
  const fetchInvitations = useFetchInvitations()

  return useCallback(async () => {
    if (!invitation) return

    try {
      // 先更新增量时间
      await fetchInvitations()
      // 再本地标识删除
      await deleteOneInvitation(invitation)
      // 最后更新列表
      updateInvitationsUpdateTime(String(Date.now()))

      return true
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      return false
    }
  }, [flashToast])
}
