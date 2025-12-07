import type { ChatCollectType } from "~/services/java/biz-sdk/CollectService"
import type { EntityId } from "~/utils"

import { bizClient } from "./clients"

export const queryCollectList = async () => {
  const { items } = await bizClient.collect.queryCollectList()

  return items.map((item) => ({
    ...item,
    id: item.collectId,
  }))
}

export const saveCollect = async (chatType: ChatCollectType, smsgId: EntityId) => {
  return bizClient.collect.saveCollect(chatType, smsgId)
}

export const deleteCollect = async (collectId: EntityId) => {
  return bizClient.collect.deleteCollect(collectId)
}
