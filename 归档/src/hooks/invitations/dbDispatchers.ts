import { useCallback } from "react"

import { useAppDispatch } from "~/store"
import { loadInvitations } from "~/thunks"

/**
 * 返回用于加载好友邀请列表的函数
 *
 * @returns 用于加载好友邀请列表的函数
 */
export const useLoadInvitations = () => {
  const dispatch = useAppDispatch()

  return useCallback(() => dispatch(loadInvitations()), [dispatch])
}
