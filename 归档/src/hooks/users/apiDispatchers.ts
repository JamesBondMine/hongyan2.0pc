import { useCallback } from "react"

import { users } from "~/services"

/**
 * 返回用于更新好友 列表的函数
 *
 * @returns 用于更新好友 列表的函数
 */
export const useFetchFriends = () => {
  return useCallback((pageNumber?: number, pageSize?: number) => users.fetchFriends({ pageNumber, pageSize }), [])
}
