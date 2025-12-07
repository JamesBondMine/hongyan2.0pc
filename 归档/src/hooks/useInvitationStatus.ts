import type { Invitation, InvitationStatus } from "~/entities"

import { useInvitationPeerId } from "./users"

/**
 * 返回邀请在某个时间点的状态
 *
 * @param invitation 邀请 entity
 * @param currentDate 当前时间点
 * @returns 邀请在某个时间点的状态
 */
export const useInvitationStatus = (invitation: Invitation, currentDate: Date): InvitationStatus => {
  const { beStatus, fromUserUid, expireTime } = invitation

  const peerUserId = useInvitationPeerId(invitation)

  if (beStatus === 1) {
    return "ACCEPTED"
  }

  const currentTime = currentDate.getTime()
  const expireTimeStamp = new Date(expireTime).getTime()

  if (currentTime > expireTimeStamp) {
    return "EXPIRED"
  }

  if (peerUserId === fromUserUid) {
    return "PENDING"
  }

  return "SENT"
}
