import { Message, MessageSendFailedReason, TranslateMessage, TranslateMessageMap } from "~/entities"
import { EntityId } from "~/utils"

import { Action } from "../store"

/**
 * 将消息添加到消息队列。
 *
 * @param {Message} message - 要添加到消息队列的消息。
 */
export const enqueueMessage = (message: Message): Action => {
  return { type: "ENQUEUE_MESSAGE", payload: { message } }
}

/**
 * 设置消息的动作创建函数。
 *
 * @param {Record<EntityId, Message>} messages - 要设置的消息记录对象。
 *
 * @returns {Object} 包含类型和负载的对象。
 */
export const setMessages = (messages: Record<EntityId, Message>) => {
  return { type: "SET_MESSAGES", payload: messages }
}

/**
 * 设置会话消息的动作创建函数。
 *
 * @param {EntityId} conversationId - 要设置消息的会话ID。
 * @param {Record<EntityId, Message>} messages - 要设置的消息记录对象。
 * @param messageToTal 存放当前会话全部消息总数
 * @returns {Action} 包含类型和负载的动作对象。
 */
export const setConversationMessages = (
  conversationId: EntityId,
  messages: Record<EntityId, Message>,
  messageToTal?: number,
): Action => {
  return { type: "SET_CONVERSATION_MESSAGES", payload: { conversationId, messages, messageToTal } }
}
/**
 * 添加消息到消息映射。
 *
 * @param {Message} message - 要添加到消息映射的消息。
 */
export const addMessage = (message: Message): Action => {
  return { type: "ADD_MESSAGE", payload: { message } }
}

/**
 * 从消息队列中删除消息。
 *
 * @param {EntityId} id - 要从消息队列中删除的消息的 ID。
 */
export const deleteEnqueueMessage = (id: EntityId): Action => {
  return { type: "DELETE_ENQUEUE_MESSAGE", payload: { message: { id } } }
}

export type UpdateMessageProps = {
  id: EntityId
  properties: Partial<Message>
  newId?: EntityId
  conversationId?: EntityId
}

/**
 * 更新特定消息。
 *
 * @param {EntityId} id - 要更新的消息的 ID。
 * @param {Partial<Message>} properties - 要更新的消息的部分属性。
 * @param {EntityId} newId - 可选，新的消息 ID（用于更新键）。
 */
export const updateMessage = ({ id, newId, conversationId, properties }: UpdateMessageProps): Action => {
  return {
    type: "UPDATE_MESSAGE",
    payload: { conversationId, id, newId, properties },
  }
}

export const updateRequeueMessage = (queueId: EntityId, reason?: MessageSendFailedReason): Action => {
  return {
    type: "UPDATE_RENQUEUE_MESSAGE",
    payload: { queueId, reason },
  }
}

export const rawUpdateGroupLastFileQueue = (queueId: EntityId, time: number) => {
  return {
    type: "UPDATE_GROUP_LAST_FILE_QUEUE",
    payload: {
      queueId,
      time,
    },
  }
}

export const updateTranslateMessage = (payload: TranslateMessage) => {
  return {
    type: "UPDATE_MESSAGE_TRANSLATE",
    payload: payload,
  }
}

export const updateTranslateMessageAll = (payload: TranslateMessageMap) => {
  return {
    type: "UPDATE_MESSAGE_TRANSLATE_ALL",
    payload: payload,
  }
}

// 删除群组内特定人所有会话
export const clearSpecificPeopleConversation = ({
  conversationId,
  selectId,
  filteredData,
}: {
  conversationId: EntityId
  selectId: EntityId[]
  filteredData: Record<EntityId, Message>
}) => {
  return {
    type: "CLEAR_SPECIFIC_PEOPLE_CONVERSATION",
    payload: { conversationId, selectId, filteredData },
  }
}

export const clearMessageConversation = ({
  conversationId,
  timestamp,
  isOnlyClearState = false,
}: {
  conversationId: EntityId
  timestamp?: number
  isOnlyClearState?: boolean
}) => {
  return {
    type: "CLEAR_MESSAGE",
    payload: { conversationId, timestamp, isOnlyClearState },
  }
}

// 记录消息列表更新时间
export const setMessageUpdateTime = (time: number) => {
  return {
    type: "SET_MESSAGE_UPDATE_TIME",
    payload: time,
  }
}

// 设置会话中定位消息
export const setLocationMessage = (message?: Message) => {
  return {
    type: "SET_LOCATION_MESSAGE",
    payload: message,
  }
}
