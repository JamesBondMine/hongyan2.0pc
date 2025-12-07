import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import type { User } from "~/entities"
import { invitations } from "~/services"
import { updateInvitationsUpdateTime } from "~/StateManager"
import { isShowErrorMessage } from "~/utils/service"

import { useFetchInvitations } from "./invitations"
import { useFlashToast } from "./toasts"
import { useUnsetSendInvitationDialog } from "./users"

/**
 * 返回用于接受好友邀请的函数
 *
 * @returns 用于接受好友邀请的函数
 */
export const useSendInvitation = () => {
  const { t } = useTranslation()

  const fetchInvitations = useFetchInvitations()
  const unsetSendInvitationDialog = useUnsetSendInvitationDialog()
  const flashToast = useFlashToast()

  return useCallback(
    // @param user 好友邀请发来的用户
    async (user: User | undefined) => {
      if (!user) {
        return
      }

      try {
        await invitations.sendInvitation(String(user.id))
        await fetchInvitations()
        // 触发数据变更
        updateInvitationsUpdateTime(String(Date.now()))
        unsetSendInvitationDialog()
        flashToast(t("已发送"))
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
    },
    [t, fetchInvitations, unsetSendInvitationDialog, flashToast],
  )
}
