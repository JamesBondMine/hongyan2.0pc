import { useCallback } from "react"

import { useAppDispatch } from "~/store"
import { loadBlockListFriend, loadFriends, loadUser } from "~/thunks"
import type { EntityId } from "~/utils"

/**
 * 返回用于加载特定用户的函数
 *
 * @returns 用于加载特定用户的函数
 */
export const useLoadUser = () => {
  const dispatch = useAppDispatch()

  return useCallback((id: EntityId, withFriend?: boolean) => dispatch(loadUser({ id, withFriend })), [dispatch])
}

/**
 * 返回用于加载黑名单列表好友 ID 列表的函数
 *
 * @returns 用于加载黑名单列表好友 ID 列表的函数
 */
export const useLoadBlockListFriend = () => {
  const dispatch = useAppDispatch()

  return useCallback(() => dispatch(loadBlockListFriend()), [dispatch])
}

/**
 * 返回用于加载好友 列表的函数
 *
 * @returns 用于加载好友 列表的函数
 */
export const useLoadFriends = () => {
  const dispatch = useAppDispatch()

  return useCallback(() => dispatch(loadFriends()), [dispatch])
}
