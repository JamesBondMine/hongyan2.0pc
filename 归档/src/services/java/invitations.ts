import type { Invitation } from "~/entities"
import type { FetchInvitationsFunction, SendInvitationFunction } from "~/services/api"
import { updateInvitationsUnReadNum } from "~/StateManager"
import {
  countUnReadInvitations,
  getInvitationsLatestUpdateTime,
  seInvitationsLatestSyncTime,
  updateManyInvitations,
} from "~/utils"

import { bizClient } from "./clients"

/**
 * 发送好友邀请
 *
 * @param paramUserId 用户 ID 参数
 */
export const sendInvitation: SendInvitationFunction = async (paramUserId) => {
  await bizClient.friend.addFriend(paramUserId)
}

// 过滤好友邀请数据
export const filterInvitations = (invitations: Invitation[]) => {
  return invitations.filter(
    ({ sendTime, delTime }) => !delTime || new Date(delTime).getTime() < new Date(sendTime).getTime(),
  )
}

// 格式化好友邀请数据
export const formatInvitations = (invitations: Invitation[]) => {
  return invitations.reduce((list, current) => {
    list[current.id] = current

    return list
  }, {} as Record<string, Invitation>)
}

// 更新未读数
export const updateInvitationsUnRead = async () => {
  // 获取最新未读数
  const countNum = await countUnReadInvitations()
  // 设置未读
  updateInvitationsUnReadNum(countNum)
}

/**
 * 增量好友请求列表数据
 */
export const fetchInvitations: FetchInvitationsFunction = async (pageNumber = 1, pageSize = 100) => {
  let discontinue = false

  // 本地记录更新时间
  let localSyncTime: string | undefined
  // 上次更新时间
  const lastUpdateTime = await getInvitationsLatestUpdateTime()
  const lastSyncTime = lastUpdateTime ? Number(lastUpdateTime) : undefined

  try {
    // 递归查询所有数据
    do {
      const {
        data: { records: syncInvitations },
        clientTime,
      } = await bizClient.friend.syncReqList({
        pageNumber,
        pageSize,
        lastSyncTime,
      })

      localSyncTime = clientTime

      if (syncInvitations && syncInvitations.length) {
        // 处理数据
        const localInvitations = syncInvitations.map(({ hashKey, beStatus, latestUpdateTime }) => ({
          hashKey,
          beStatus,
          latestUpdateTime,
        }))
        // 更新本地数据
        await updateManyInvitations(localInvitations)
      }

      if (!syncInvitations || !syncInvitations.length || syncInvitations.length < pageSize) {
        discontinue = true
      } else {
        pageNumber++
      }
    } while (!discontinue)

    // 本地有数据更新，记录时间
    if (localSyncTime) {
      // 设置增量时间
      seInvitationsLatestSyncTime(localSyncTime)
    }

    // 更新未读数
    updateInvitationsUnRead()
  } catch (error) {
    console.log(error)
  }

  // 为了在发送和收到的邀请中只取最新的，需要重新计算 id，并按时间排序，然后取最后的邀请
  // const invitationsRecords = invitations
  //   .map((invitation) => {
  //     const id = [invitation.fromUserUid, invitation.beUserUid].sort().join("")
  //     const expiredAt = new Date(invitation.expireTime).getTime()
  //     const accepted = invitation.beStatus === 1 // 0: 申请中 / 1: 已通过 / 2: 已过期
  //     const sendTimeAt = new Date(invitation.sendTime).getTime()

  //     return { id, expiredAt, accepted, sendTimeAt, ...invitation }
  //   })
  //   .sort(({ expiredAt: left }, { expiredAt: right }) => left - right)
  //   .reduce<Record<string, Invitation>>(
  //     (list, { id, expiredAt, sendTimeAt, ...restFields }) => ({
  //       ...list,
  //       [id]: { id, ...restFields, expiredAt, sendTimeAt },
  //     }),
  //     {},
  //   )
  // userModule.dispatch(setUserNotifications(invitationsRecords))
  // return Object.values(invitationsRecords)
}

/**
 * 接受好友邀请
 *
 * @param paramUserId 用户 ID 参数
 */
export const acceptInvitation = async (paramUserId: string) => {
  return await bizClient.friend.friendReqVerify(paramUserId)
}

/**
 * 废弃
 * 删除好友邀请
 *
 * @param paramUserId 好友用户 ID
 * @param paramUserName	好友的账号名称
 */
export const deleteInvitation = async (paramUserId: string) => {
  await bizClient.friend.deleteInvitation(paramUserId)
}
