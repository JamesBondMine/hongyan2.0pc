import { createEntityAdapter, createSlice, PayloadAction } from "@reduxjs/toolkit"
import { default as Storage } from "store"

import { GROUP_SENDING_LATEST_MESSAGE } from "~/constant"
import type { EntityIdPopup, Message, ReadStatus } from "~/entities"
import type { CardMessageObject } from "~/proto"
import { getMessagesDatabase } from "~/thunks"
import { createCRUDReducersHelper, EntityId, entityIdComparer } from "~/utils"
import { GroupQrCodeMessageProps, LatestGroupSendingMessageType } from "~/utils/types"
/**
 * 消息 entity adapter
 */
export const messagesAdapter = createEntityAdapter<Message>({ sortComparer: entityIdComparer })

/**
 * 消息 slice
 */
export const messagesSlice = createSlice({
  name: "messages",
  initialState: messagesAdapter.getInitialState<{
    messagesQueue: Record<EntityId, number> // 消息 ID => 重试次数
    fileMessagesQueue: Record<EntityId, boolean> // 消息 ID => 发送中（仅在发送中展示消息）
    recallConfirmationModalMessageId?: EntityId
    deleteConfirmationModalMessageId?: EntityId
    messageDetailsModal?: EntityIdPopup
    collectDetailsModal?: EntityIdPopup
    currentForwardCardMessage?: CardMessageObject["body"]
    latestGroupSendingMessage?: LatestGroupSendingMessageType
    systemNotificationDetailsModal?: EntityIdPopup
    groupQrCodeMessage?: GroupQrCodeMessageProps
  }>({
    messagesQueue: {},
    fileMessagesQueue: {},
    latestGroupSendingMessage: Storage.get(GROUP_SENDING_LATEST_MESSAGE),
  }),
  reducers: {
    ...createCRUDReducersHelper<Message>(messagesAdapter, getMessagesDatabase),

    setMessage(state, action: PayloadAction<Message>) {
      void getMessagesDatabase()?.upsertOne(action.payload)
    },
    setMessageReadStatus(state, action: PayloadAction<{ id: EntityId; readStatus: ReadStatus }>) {
      const { id, readStatus } = action.payload
      const update = { id, changes: { readStatus } }

      void getMessagesDatabase()?.updateOne(update)
      messagesAdapter.updateOne(state, update)
    },
    setRecallConfirmationModalMessageId(state, action: PayloadAction<EntityId | undefined>) {
      state.recallConfirmationModalMessageId = action.payload
    },
    setDeleteConfirmationModalMessageId(state, action: PayloadAction<EntityId | undefined>) {
      state.deleteConfirmationModalMessageId = action.payload
    },
    setMessageDetailsModal(state, action: PayloadAction<EntityIdPopup | undefined>) {
      state.messageDetailsModal = action.payload
    },
    setCollectDetailsModal(state, action: PayloadAction<EntityIdPopup | undefined>) {
      state.collectDetailsModal = action.payload
    },
    updateCurrentForwardCardMessage(state, action: PayloadAction<CardMessageObject["body"] | undefined>) {
      state.currentForwardCardMessage = action.payload
    },
    updateLatestGroupSendingMessage(state, action: PayloadAction<LatestGroupSendingMessageType | undefined>) {
      state.latestGroupSendingMessage = action.payload
      Storage.set(GROUP_SENDING_LATEST_MESSAGE, action.payload)
    },
    setSystemNotificationDetailsModal(state, action: PayloadAction<EntityIdPopup | undefined>) {
      state.systemNotificationDetailsModal = action.payload
    },
    updateGroupQrCodeMessage(state, action: PayloadAction<GroupQrCodeMessageProps | undefined>) {
      state.groupQrCodeMessage = action.payload
    },
  },
  extraReducers: (builder) => {
    // builder.addCase(loadMessagesQueue.fulfilled, (state, action) => {
    //   state.messagesQueue = action.payload
    // })
    // builder.addCase(loadMessagesByIds.fulfilled, (state, action) => {
    //   messagesAdapter.setMany(state, action.payload)
    // })
  },
})

export const { updateCurrentForwardCardMessage, updateLatestGroupSendingMessage, updateGroupQrCodeMessage } =
  messagesSlice.actions
