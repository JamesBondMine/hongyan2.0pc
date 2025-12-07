import { useCallback } from "react"

import { groups } from "~/services"
import { groupModule, updateMembers } from "~/StateManager"
import type { EntityId } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

/**
 * 返回用于禁言群组成员的函数
 *
 * @param groupId 群组成员所在群组
 * @param userId 群组成员用户 ID
 * @returns 用于退出群组的函数
 */
export const useMuteGroupMember = (groupId: EntityId, userId: EntityId) => {
  const flashToast = useFlashToast()

  return useCallback(
    async (mute: boolean, duration?: number) => {
      try {
        await groups.saveGroupMemberMuteDuration(groupId, [userId], mute, duration)
        groupModule.dispatch(
          updateMembers(groupId, {
            memberIds: [userId],
            properties: { muted: mute, duration },
          }),
        )

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [groupId, userId, flashToast],
  )
}
