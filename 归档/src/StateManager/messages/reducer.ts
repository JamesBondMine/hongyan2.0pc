import { Draft } from "immer"

import { Action } from "../store"

import {
  handleAddMessage,
  handleClearMessageConversation,
  handleClearSpecificPeopleConversation,
  handleDeleteEnqueueMessage,
  handleEnqueueMessage,
  handleRawUpdateGroupLastFileQueue,
  handleSetConversationMessages,
  handleSetLocationMessage,
  handleSetMessageListUpdateTime,
  handleSetMessages,
  handleUpdateMessage,
  handleUpdateRenqueueMessage,
  handleUpdateTranslateMessage,
  handleUpdateTranslateMessageAll,
} from "./dispatch"
import { MessagesModuleModuleStroe } from "./messageModule"

export function messagesReducer(state: Draft<MessagesModuleModuleStroe>, action: Action): void {
  switch (action.type) {
    case "SET_MESSAGES":
      handleSetMessages(state, action)
      break
    case "ENQUEUE_MESSAGE":
      handleEnqueueMessage(state, action)
      break
    case "ADD_MESSAGE":
      handleAddMessage(state, action)
      break
    case "UPDATE_MESSAGE":
    case "UPDATE_CONVERSATION_MESSAGES":
      handleUpdateMessage(state, action)
      break
    case "DELETE_ENQUEUE_MESSAGE":
      handleDeleteEnqueueMessage(state, action)
      break
    case "SET_CONVERSATION_MESSAGES":
      handleSetConversationMessages(state, action)
      break
    case "UPDATE_RENQUEUE_MESSAGE":
      handleUpdateRenqueueMessage(state, action)
      break
    case "UPDATE_GROUP_LAST_FILE_QUEUE":
      handleRawUpdateGroupLastFileQueue(state, action)
      break
    case "UPDATE_MESSAGE_TRANSLATE":
      handleUpdateTranslateMessage(state, action)
      break
    case "UPDATE_MESSAGE_TRANSLATE_ALL":
      handleUpdateTranslateMessageAll(state, action)
      break
    case "CLEAR_SPECIFIC_PEOPLE_CONVERSATION":
      handleClearSpecificPeopleConversation(state, action)
      break
    case "CLEAR_MESSAGE":
      handleClearMessageConversation(state, action)
      break
    case "SET_MESSAGE_UPDATE_TIME":
      handleSetMessageListUpdateTime(state, action)
      break
    case "SET_LOCATION_MESSAGE":
      handleSetLocationMessage(state, action)
      break
    default:
      break
  }
}
