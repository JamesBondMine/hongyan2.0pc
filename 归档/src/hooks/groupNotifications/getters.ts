import type { GroupNotifications } from "~/entities"
import { useGroupModel } from "~/StateManager"

/**
 * 返回群通知列表
 *
 * @returns 群通知 列表
 */
export const useGroupNotifications = (): GroupNotifications[] => {
  return Object.values(useGroupModel("groupNotifications"))
    .filter((item: GroupNotifications) => item != null)
    .sort(({ beInviteTime: left }, { beInviteTime: right }) => new Date(right).getTime() - new Date(left).getTime())
}

/**
 * 返回收到的群通知数
 *
 * @returns 收到的群通知数
 */
export const useGroupNotificationsCount = () => {
  return useGroupModel("groupNotificationsUnReadMessage").unReadCount
}

/**
 * 返回收到的未读群通
 *
 * @returns 收到的群通知数
 */
export const useGroupNotificationsUnRead = () => {
  return useGroupModel("groupNotificationsUnReadMessage")
}
