import { useCallback, useMemo } from "react"

import { useFriends } from "~/hooks"
import type { EntityId } from "~/utils"

export * from "./actionDispatchers"
export * from "./apiDispatchers"
export * from "./dbDispatchers"
export * from "./getters"

/**
 * 返回用于判断用户是否为好友的函数
 *
 * @returns 用于判断用户是否为好友的函数
 */
export const useIsFriend = () => {
  const friendIds = useFriends().map((friend) => friend.id)
  const friendIdsSet = useMemo(() => new Set(friendIds), [friendIds])

  return useCallback((userId: EntityId) => friendIdsSet.has(userId), [friendIdsSet])
}
