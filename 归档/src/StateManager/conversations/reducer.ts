import { Draft } from "immer"

import { Action } from "../store"

import { ConversationModuleStroe } from "./conversationModule"
import {
  handleAddConversation,
  handleClearConversation,
  handleDeleteConversation,
  handleDoubleMessage,
  handleSetConversation,
  handleSetConversationListUpdateTime,
  handleSetConversationQuotedId,
  handleSetCurrentConversationId,
  handleSetDiscoverPageList,
  handleSetSendMessageTranslateConfig,
  handleUpdateConversation,
  handleUpdateConversationUnread,
  handleSetDefaultTranslateConfig,
} from "./dispatch"

/**
 * 会话模块的 reducer 函数
 *
 * @param {Draft<ConversationModuleStroe>} state - 草稿状态
 * @param {Action} action - 动作对象
 */
export function conversationReducer(state: Draft<ConversationModuleStroe>, action: Action) {
  switch (action.type) {
    case "SET_CONVERSATIONS":
      handleSetConversation(state, action)
      break

    case "SET_CURRENT_CONVERSATIONS_ID":
      handleSetCurrentConversationId(state, action)
      break

    case "UPDATE_CONVERSATION":
      handleUpdateConversation(state, action)
      break

    case "DELETE_CONVERSATION":
      handleDeleteConversation(state, action)

      break
    case "ADD_CONVERSATION":
      handleAddConversation(state, action)
      break

    case "CLEAR_CONVERSATION_ID":
      handleClearConversation(state, action)
      break

    case "UPDATE_CONVERSATION_UNREAD":
      handleDoubleMessage(state)
      break

    case "SET_SEND_MESSAGE_TRANSLATE_CONFIG":
      handleSetSendMessageTranslateConfig(state, action)
      break

    // case "SET_MESSAGE_TRANSLATE_CONFIG":
    //   handleSetMessageTranslateConfig(state, action)
    //   break

    case "SET_CONVERSATIONS_UPDATE_TIME":
      handleSetConversationListUpdateTime(state, action)
      break

    case "SET_CONVERSATION_QUOTED_ID":
      handleSetConversationQuotedId(state, action)
      break

    case "UPDATE_CONVERSATIONS_UNREAD":
      handleUpdateConversationUnread(state, action)
      break
    case "SET_DISCOVER_PAGE_LIST":
      handleSetDiscoverPageList(state, action)
      break
    case "SET_DEFAULT_TRANSLATE_CONFIG":
      handleSetDefaultTranslateConfig(state, action)
      break

    // case "SET_CONVERSATION_READ_LIST":
    //   handleSetConversationReadList(state, action)
    //   break

    default:
      break
  }
}
