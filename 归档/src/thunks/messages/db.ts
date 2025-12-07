import { createAsyncThunk, EntityId } from "@reduxjs/toolkit"

import { Message } from "~/entities"
import { IMChatMessage_MessageType } from "~/proto/im_message"
import type { GroupMessage } from "~/services/java/biz-sdk/MessageService"
import { FindMessage, SingleMessage } from "~/services/java/biz-sdk/MessageService"
import { session } from "~/session"
import {
  generateATBody,
  generateBackBody,
  generateForwardBody,
  generateGroupNoticeBody,
  generateTextBody,
} from "~/thunks/messages/utils"

export const getMessagesDatabase = () => session.objectStore<Message>(session.userId, "messages")
export const getConversationMessageDatabase = () => session.objectStore(session.userId, "conversationMessages")

/**
 * 通过消息的 ID 列表加载消息的 thunk
 */
export const loadMessagesByIds = createAsyncThunk<Message[], EntityId[]>(
  "messages/loadMessagesByIds",
  async (ids: EntityId[], api) => {
    const messageDatabase = getMessagesDatabase()

    if (!messageDatabase) {
      return api.rejectWithValue(ids)
    }

    return (await Promise.all(ids.map(async (id) => messageDatabase.getById(id)))).filter(
      (message) => message !== undefined,
    ) as Message[]
  },
)

export const generateMessageBody = (msg: SingleMessage | GroupMessage | FindMessage) => {
  let tempBody = JSON.parse(msg.body)

  switch (msg.mtype) {
    case IMChatMessage_MessageType.ForwardMessage:
      tempBody = generateForwardBody(tempBody)
      break
    case IMChatMessage_MessageType.AtMessage:
      tempBody = generateATBody(tempBody)
      break
    case IMChatMessage_MessageType.GroupNotice:
      tempBody = generateGroupNoticeBody(tempBody)
      break
    case IMChatMessage_MessageType.TextMessage:
      tempBody = generateTextBody(tempBody)
      break
    case IMChatMessage_MessageType.BackMessage:
      tempBody = generateBackBody(tempBody)
      break
  }

  return tempBody
}
