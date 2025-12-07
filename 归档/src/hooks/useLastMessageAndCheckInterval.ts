import { useCallback } from "react"
import Storage from "store"

import { useMessageModel } from "~/StateManager"
import { EntityId } from "~/utils"

const groupMessageInterval = Storage.get("groupMessageInterval")

export const useLastMessageAndCheckInterval = () => {
  const rawGroupLastFileQueue = useMessageModel("rawGroupLastFileQueue")

  return useCallback(
    (conversationId: EntityId) => {
      const diffTime = rawGroupLastFileQueue[conversationId] + groupMessageInterval
      const currentTime = new Date().getTime()

      return diffTime > currentTime
    },
    [rawGroupLastFileQueue],
  )
}
