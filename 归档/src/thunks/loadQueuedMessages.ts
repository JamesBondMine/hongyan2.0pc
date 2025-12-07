import { createAsyncThunk, EntityId } from "@reduxjs/toolkit"

import { loadMessagesByIds } from "./messages"
import { loadMessagesQueue } from "./settings"

/**
 * 从数据库加载队列消息列表
 */
export const loadQueuedMessages = createAsyncThunk("messages/loadQueuedMessages", async (_never, api) => {
  const thunkActionPayload = await api.dispatch(loadMessagesQueue())

  if (thunkActionPayload.meta.requestStatus === "fulfilled") {
    const queueIds = Object.keys(thunkActionPayload.payload as Record<EntityId, never>) as EntityId[]

    void api.dispatch(loadMessagesByIds(queueIds))
  }
})
