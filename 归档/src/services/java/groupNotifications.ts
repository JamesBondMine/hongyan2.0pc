import type { AcceptGroupFunction, FetchGroupNotificationsFunction } from "~/services/api"
import { groupModule, setGroupNotifications } from "~/StateManager"

import { bizClient } from "./clients"

/**
 * 抓取群通知列表
 *
 * @returns 抓取到的群通知列表
 */
export const fetchGroupNotifications: FetchGroupNotificationsFunction = async () => {
  const { records } = await bizClient.group.groupNotificationsReqList()
  // 需要重新计算 id，并按时间排序
  // const invitationsRecords = records
  //   .map(({ beInviteUserId: fromId, userUid: toId, beInviteTime, beStatus: accepted, groupId, memreqUuid }) => {
  //     const expiredAt = new Date(beInviteTime).getTime()
  //     const id = [fromId, toId, groupId].sort().join("")

  //     //0：初始化 1：申请 2：通过 3：过期 4:已进群 5.拒绝
  //     return { id, fromId, toId, expiredAt, accepted, groupId, memreqUuid }
  //   })
  //   .sort(({ expiredAt: left }, { expiredAt: right }) => right - left)
  const invitationsRecords = records
    .map((invitations) => {
      const expiredAt = new Date(invitations.beInviteTime).getTime()

      //0：初始化 1：申请 2：通过 3：过期 4:已进群 5.拒绝
      return { ...invitations, expiredAt }
    })
    .sort(({ expiredAt: left }, { expiredAt: right }) => right - left)

  groupModule.dispatch(setGroupNotifications(invitationsRecords))
}

/**
 * 同意/拒绝入群
 *
 * @param groupId 群组 ID 参数
 * @param status 审核状态 参数
 * @param memreqUuid 唯一  ID 参数
 *
 */
export const acceptGroup: AcceptGroupFunction = async (groupId, status, memreqUuid) => {
  await bizClient.group.groupMemberReqVerify(groupId, status, memreqUuid)
}
