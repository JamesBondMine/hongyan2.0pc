import { Conversation } from "~/entities"
import { DiscoverPageItem } from "~/services/java/biz-sdk/FriendService"
import { EntityId } from "~/utils"

import { Action } from "../store"

import { MessageTranslateConfig } from "./conversationModule"

/**
 * 设置会话列表
 */
export const setConversations = (conversations: Conversation[]): Action => {
  const newConversations = conversations.reduce((acc, item) => {
    acc[item.id] = item

    return acc
  }, {} as Record<EntityId, Conversation>)

  return { type: "SET_CONVERSATIONS", payload: newConversations }
}

export const setCurrentConversationId = (id?: EntityId) => {
  return { type: "SET_CURRENT_CONVERSATIONS_ID", payload: id }
}
// 双击消息触发action更新
export const doubleClickMessageAction = (): Action => {
  return { type: "UPDATE_CONVERSATION_UNREAD" }
}
/**
 * 删除会话
 */
export const deleteConversation = (id: EntityId): Action => {
  return { type: "DELETE_CONVERSATION", payload: { id } }
}

/**
 * 添加会话
 */
export const addConversation = (conversation: Conversation): Action => {
  return { type: "ADD_CONVERSATION", payload: { id: conversation.id, conversation } }
}

/**
 * 清除当前会话 ID
 */
export const clearCurrentConversationId = (): Action => {
  return { type: "CLEAR_CONVERSATION_ID", payload: { id: undefined } }
}

/**
 * 更新特定会话
 */
export const updateConversation = (id: EntityId, properties: Partial<Conversation>): Action => {
  return {
    type: "UPDATE_CONVERSATION",
    payload: { id, properties },
  }
}

export const setSendMessageTranslateConfig = (payload: MessageTranslateConfig[]) => {
  return {
    type: "SET_SEND_MESSAGE_TRANSLATE_CONFIG",
    payload,
  }
}

// 保存翻译的默认配置
export const setDefaultTranslateConfig = (payload: MessageTranslateConfig) => {
  return {
    type: "SET_DEFAULT_TRANSLATE_CONFIG",
    payload,
  }
}

// 内容翻译的配置
export const setMessageTranslateConfig = (payload: MessageTranslateConfig) => {
  return {
    type: "SET_MESSAGE_TRANSLATE_CONFIG",
    payload,
  }
}

// 记录会话列表更新时间，用于会话列表增量更新
export const setConversationsUpdateTime = (time: number) => {
  return {
    type: "SET_CONVERSATIONS_UPDATE_TIME",
    payload: time,
  }
}

// 设置会话的消息引用
export const setConversationQuotedId = (conversationId: EntityId, quotedId?: EntityId) => {
  return {
    type: "SET_CONVERSATION_QUOTED_ID",
    payload: { conversationId, quotedId },
  }
}

// 更新会话未读总数
export const updateConversationUnread = (unreadCount: number) => {
  return {
    type: "UPDATE_CONVERSATIONS_UNREAD",
    payload: unreadCount,
  }
}

// 发现页列表
export const setDiscoverPageList = (discoverPageList: DiscoverPageItem[]) => {
  return {
    type: "SET_DISCOVER_PAGE_LIST",
    payload: discoverPageList,
  }
}

// 设置会话清空未读数时间列表
// export const setConversationReadList = (conversationReadList: ConversationReadItemType[]) => {
//   return {
//     type: "SET_CONVERSATION_READ_LIST",
//     payload: conversationReadList,
//   }
// }
