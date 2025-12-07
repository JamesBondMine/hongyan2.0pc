import { useCallback } from "react"

import type { EntityId } from "~/utils"

import { useBlockListFriend } from "./users"

export const useIsBlockListFriend = () => {
  const blockListFriend = useBlockListFriend()

  return useCallback((id: EntityId) => blockListFriend.some((friend) => friend.id === id), [blockListFriend])
}
