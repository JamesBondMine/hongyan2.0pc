import { createEntityAdapter, createSlice, PayloadAction } from "@reduxjs/toolkit"

import type { Conversation } from "~/entities"
import { SendFileType } from "~/entities"
import { getConversationsDatabase } from "~/thunks"
import { conversationComparer, createCRUDReducersHelper, EntityId } from "~/utils"

/**
 * 会话 entity adapter
 */
export const conversationsAdapter = createEntityAdapter<Conversation>({ sortComparer: conversationComparer })

/**
 * 会话 slice
 */
export const conversationsSlice = createSlice({
  name: "conversations",
  initialState: conversationsAdapter.getInitialState<{
    currentConversationId?: EntityId
    sendFileConfirmationModalConversationId?: EntityId
    sendFileType?: SendFileType
    setSendFileConfirmationModal?: File
  }>({}),
  reducers: {
    ...createCRUDReducersHelper<Conversation>(conversationsAdapter, getConversationsDatabase),

    setSendFileConfirmationModal(state, action: PayloadAction<File | undefined>) {
      state.setSendFileConfirmationModal = action.payload
    },
  },
})
