import { useCallback } from "react"

import { invitations } from "~/services"

/**
 * 返回用于更新好友邀请列表的函数
 *
 * @returns 用于更新好友邀请列表的函数
 */
export const useFetchInvitations = () => {
  return useCallback(() => invitations.fetchInvitations(), [])
}
