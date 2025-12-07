import { useCallback } from "react"

import type { GroupNotifications, GroupNotificationsStatus } from "~/entities"
import { useFetchGroups } from "~/hooks"
import { groupNotifications } from "~/services"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

/**
 * 返回用于接受群通知邀请的函数
 *
 * @param user 群通知邀请发来的用户
 * @returns 用于接受群通知邀请的函数
 */
export const useAcceptGroupNotifications = (groupId: string, memreqUuid: string) => {
  const fetchGroups = useFetchGroups()
  const flashToast = useFlashToast()

  return useCallback(
    async (_: any, status: number) => {
      if (!groupId) {
        return
      }

      try {
        await groupNotifications.acceptGroup(groupId, status, memreqUuid)
        await Promise.all([groupNotifications.fetchGroupNotifications(), fetchGroups()])
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
    },
    [groupId, fetchGroups, flashToast, memreqUuid],
  )
}

/**
 * 返回群通知某条的状态
 * 0：初始化 1：申请 2：通过 3：过期 4:已进群 5.拒绝
 * @param groupNotifications 邀请 entity
 * @returns 群通知某条的状态
 */

export const useGroupNotificaStatus = (groupNotifications: GroupNotifications): GroupNotificationsStatus => {
  const { beStatus } = groupNotifications

  switch (beStatus) {
    case 2:
    case 4:
      return "ACCEPTED"
    case 3:
      return "EXPIRED"
    case 1:
      return "PENDING"
    case 5:
      return "REJECT"
    default:
      return "SENT"
  }
}
