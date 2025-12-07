import { EntityId } from "@reduxjs/toolkit"

import { DEFAULT_FRIEND_ID } from "~/constant"
import { Conversation, parseConversationId } from "~/entities"
import { CONVERSATION_TYPE, CONVERSATION_TYPE_MAPPING } from "~/proto"
import type {
  DeleteMessageFunction,
  DoNotDisturbFunction,
  ReadMessageFunction,
  RecallMessageFunction,
  StickToTopFunction,
} from "~/services/api"
import { ClearMessageFunction } from "~/services/api"

import { bizClient } from "./clients"

/**
 * 撤回消息
 *
 * @param conversation 消息所属的会话
 * @param message 消息
 */
export const recallMessage: RecallMessageFunction = async (message) => {
  const [type, targetId] = parseConversationId(message.conversationId)

  const chatType = CONVERSATION_TYPE_MAPPING[type]
  const uid = message.fromUserId

  return bizClient.message.messageRecall({
    chatType,
    uid,
    receiveId: String(targetId),
    sMsgId: String(message.ackMsgId),
  })
}

/**
 * 删除消息
 *
 * @param conversation 消息所属的会话
 * @param message 消息
 * @param biDirection 双向删除
 */
export const deleteMessage: DeleteMessageFunction = async (conversation, message, biDirection) => {
  const chatType = CONVERSATION_TYPE_MAPPING[conversation.type]

  await bizClient.message.deleteMsg(chatType, biDirection ? 2 : 1, String(conversation.targetId), String(message.id))
}
/**
 * 批量删除消息
 * @param conversation 消息所属的会话
 * @param messageIdList 待消息id数组
 * @param biDirection 双向删除
 */
export const deleteMessages = async (
  conversation: Conversation,
  messageIdList: EntityId[],
  biDirection: boolean,
): Promise<void> => {
  const chatType = CONVERSATION_TYPE_MAPPING[conversation.type]

  await bizClient.message.deleteMsgs(chatType, biDirection ? 2 : 1, String(conversation.targetId), messageIdList)
}
/**
 * 清空消息
 * @param conversation 消息所属的会话
 */
export const clearMessage: ClearMessageFunction = async (conversation) => {
  const chatType = CONVERSATION_TYPE_MAPPING[conversation.type]

  await bizClient.message.clearMsg(chatType, String(conversation.targetId))
}

/**
 * 已读消息
 *
 * @param message 消息
 */
export const readMessage: ReadMessageFunction = async (message) => {
  const [type, targetId] = parseConversationId(message.conversationId)
  const chatType = CONVERSATION_TYPE_MAPPING[type]

  await bizClient.message.readMessage(
    chatType,
    type === "GROUP" ? targetId : undefined,
    String(message.fromUserId),
    String(message.id),
  )
}

/**
 * 群通知已读方法
 *
 * @param messageId 消息
 */
export const groupNotificationsReadMessage = async (messageId: EntityId) => {
  await bizClient.message.readMessage(5, undefined, DEFAULT_FRIEND_ID.GROUP_ASSISTANT, String(messageId))
}

/**
 * 免打扰
 *
 * @param conversation 会话详情
 * @param enabled 是否免打扰
 */
export const doNotDisturb: DoNotDisturbFunction = async (conversation, enabled) => {
  const { type } = conversation
  const status = enabled ? 1 : 0

  type === CONVERSATION_TYPE.FRIEND
    ? await bizClient.message.singleMessagePromt(conversation.targetId, status)
    : await bizClient.message.groupChatNoPromt(conversation.targetId, status)
}

/**
 * 置顶
 *
 * @param conversation 会话详情
 * @param enabled 是否置顶
 */
export const stickToTop: StickToTopFunction = async (conversation, enabled) => {
  const { type } = conversation
  const status = enabled ? 1 : 0
  type === CONVERSATION_TYPE.FRIEND
    ? await bizClient.message.singleMessageTop(conversation.targetId, status)
    : await bizClient.message.groupMsgTop(conversation.targetId, status)
}

// 手动推送消息
export const handleManualPushMessage = (message: Uint8Array) => bizClient.message.manualPushMessage(message)

// 所有消息已读
export const readAllMessage = () => bizClient.message.readAllMessage()
