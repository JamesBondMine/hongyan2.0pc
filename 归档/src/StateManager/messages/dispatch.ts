import { EntityId } from "@reduxjs/toolkit"
import { Draft } from "immer"
import { cloneDeep, isEmpty } from "lodash"

import { Message, TranslateMessage, TranslateMessageMap } from "~/entities"
import { deleteMessagesByConversationIdDB, saveMessageOneDB } from "~/StateManager/Init/loadMessage"
import {
  getConversationMessageDatabase,
  getMessagesDatabase,
  getSettingsDatabase,
  getTranslateMessagesDatabase,
} from "~/thunks"

import { Action } from "../store"

import { MessagesModuleModuleStroe } from "./messageModule"

/**
 * 辅助函数：更新消息映射。
 */
const updateMessageMap = (state: Draft<MessagesModuleModuleStroe>, payload: Record<string, any> | undefined) => {
  state.messageMap = { ...state.messageMap, ...payload }
}

/**
 * 处理 SET_MESSAGES action 的函数。
 *
 * @param {Draft<MessagesModuleModuleStroe>} state - 当前状态的草稿。
 * @param {Action} action - 要处理的 action 对象。
 */
export const handleSetMessages = (state: Draft<MessagesModuleModuleStroe>, action: Action): void => {
  state.messageMap = { ...state.messageMap, ...action.payload }

  void getMessagesDatabase()?.upsertMany(Object.values(action.payload))
}

export const handleSetConversationMessages = (state: Draft<MessagesModuleModuleStroe>, action: Action): void => {
  const { conversationId, messages, messageToTal } = action.payload
  // const messages
  // const totals = Number(messageToTal)
  state.conversationMessages[conversationId] = { ...state.conversationMessages[conversationId], ...messages }

  // if (totals) {
  //   state.currentConversationMessageToTal[conversationId] = { total: totals }
  // }

  // void getConversationMessageDatabase()?.upsertOne({
  //   id: conversationId,
  //   ...messages,
  // })
}
/**
 * 处理 ENQUEUE_MESSAGE action 的函数。
 *
 * @param {Draft<MessagesModuleModuleStroe>} state - 当前状态的草稿。
 * @param {Action} action - 要处理的 action 对象。
 */
export const handleEnqueueMessage = (state: Draft<MessagesModuleModuleStroe>, action: Action): void => {
  const { id } = action.payload.message

  // state.messageMap[id] = action.payload.message
  state.messageQueue[id] = 0

  void getSettingsDatabase()?.upsertOne({ id: "messagesQueue", value: { ...state.messageQueue } })
}

/**
 * 处理 ADD_MESSAGE action 的函数。
 *
 * @param {Draft<MessagesModuleModuleStroe>} state - 当前状态的草稿。
 * @param {Action} action - 要处理的 action 对象。
 */
export const handleAddMessage = (state: Draft<MessagesModuleModuleStroe>, action: Action): void => {
  const { id } = action.payload.message
  state.messageMap[id] = action.payload.message
}

/**
 * 处理 UPDATE_MESSAGE action 的函数。
 *
 * @param {Draft<MessagesModuleModuleStroe>} state - 当前状态的草稿。
 * @param {Action} action - 要处理的 action 对象。
 */
export const handleUpdateMessage = async (state: Draft<MessagesModuleModuleStroe>, action: Action) => {
  const { id, properties, conversationId } = action.payload

  if (!conversationId) return

  let message

  if (!state.conversationMessages[conversationId]) {
    message = {
      ...properties,
      id,
    }
    state.conversationMessages[conversationId] = { [id]: message }
  } else {
    message = {
      ...(state.conversationMessages[conversationId]?.[id] || {}),
      ...properties,
      id,
    }
    // 更新 conversationMessages 中的消息
    state.conversationMessages[conversationId][id] = message
  }

  void getConversationMessageDatabase()?.updateOne({
    id: conversationId,
    changes: { [id]: message },
  })
  saveMessageOneDB(JSON.parse(JSON.stringify({ conversationId, ...message }))) //JSON脱去代理结构
}

/**
 * 处理 DELETE_ENQUEUE_MESSAGE action 的函数。
 *
 * @param {Draft<MessagesModuleModuleStroe>} state - 当前状态的草稿。
 * @param {Action} action - 要处理的 action 对象。
 */
export const handleDeleteEnqueueMessage = (state: Draft<MessagesModuleModuleStroe>, action: Action): void => {
  const { id } = action.payload.message
  delete state.messageQueue[id]

  // 更新消息队列到设置数据库
  void getSettingsDatabase()?.upsertOne({ id: "messagesQueue", value: { ...state.messageQueue } })
}

/**
 * 处理更新或重新排队消息的函数
 *
 * @param {Draft<MessagesModuleModuleStroe>} state - 消息模块的状态对象（可能是一个可变的状态对象）
 * @param {Action} action - 要执行的操作对象
 */
export const handleUpdateRenqueueMessage = (state: Draft<MessagesModuleModuleStroe>, action: Action) => {
  // 从操作对象中提取队列 ID 和原因
  const { queueId, reason } = action.payload

  // 更新消息队列中的指定队列 ID 的原因，如果原因不存在，则增加 1
  state.messageQueue[queueId] = reason ?? (state.messageQueue[queueId] || 0) + 1

  // 更新消息队列到设置数据库
  void getSettingsDatabase()?.upsertOne({ id: "messagesQueue", value: { ...state.messageQueue } })
}

// TIPS：黑科技
// TODO: 临时解决上传文件消息间隔,未来重构文件上传以后删除该方法及其相关的代码
export const handleRawUpdateGroupLastFileQueue = (state: Draft<MessagesModuleModuleStroe>, action: Action) => {
  const { time, queueId } = action.payload

  const [group, number] = queueId.split("-", 3)

  const groupId = group + "-" + number

  state.rawGroupLastFileQueue[groupId] = time
}

// 更新翻译信息
export function handleUpdateTranslateMessage(
  state: Draft<MessagesModuleModuleStroe>,
  action: Action<TranslateMessage>,
) {
  if (!action.payload) return

  const { messageId, isDelete } = action.payload

  if (isDelete) {
    delete state.translateMessageMap[messageId]
    void getTranslateMessagesDatabase()?.removeOne(messageId)

    return
  }

  if (state.translateMessageMap[messageId]) {
    state.translateMessageMap[messageId] = { ...state.translateMessageMap[messageId], ...action.payload }
  } else {
    state.translateMessageMap[messageId] = action.payload
  }
}

// 从本地文件更新翻译信息
export function handleUpdateTranslateMessageAll(
  state: Draft<MessagesModuleModuleStroe>,
  action: Action<TranslateMessageMap>,
) {
  if (!action.payload) return

  state.translateMessageMap = action.payload
}

export function handleClearSpecificPeopleConversation(state: Draft<MessagesModuleModuleStroe>, action: Action): void {
  const { conversationId, selectId, filteredData } = action.payload
  for (let i = 0; i < selectId.length; i++) {
    delete state.conversationMessages[conversationId][selectId[i]]
    // void getMessagesDatabase()?.removeOne(selectId[i])
  }

  // void getConversationMessageDatabase()?.setOne({
  //   id: conversationId,
  //   ...filteredData,
  // })
}

export function handleClearMessageConversation(state: Draft<MessagesModuleModuleStroe>, action: Action): void {
  const { conversationId, timestamp, isOnlyClearState } = action.payload
  // 获取状态树消息列表数据
  const stateConversationMessages = state.conversationMessages[conversationId]

  if (!isEmpty(stateConversationMessages)) {
    const conversationMessages = cloneDeep(Object.values(stateConversationMessages))
    // 过滤时间戳之前的消息
    const newConversationMessages = conversationMessages.filter((message) => message.timestamp > timestamp)
    state.conversationMessages[conversationId] = newConversationMessages.reduce<Record<EntityId, Message>>(
      (previousValue, currentValue) => {
        previousValue[currentValue.id] = currentValue

        return previousValue
      },
      {},
    )
  }

  if (isOnlyClearState) {
    state.conversationMessagesUpdateTime = Date.now()

    return
  }

  void getConversationMessageDatabase()?.removeOne(conversationId)
  deleteMessagesByConversationIdDB({ conversationId, timestamp })
}

// 设置会话列表增量更新的时间
export function handleSetMessageListUpdateTime(state: Draft<MessagesModuleModuleStroe>, action: Action<number>): void {
  state.conversationMessagesUpdateTime = action.payload
}

// 设置会话中定位消息
export function handleSetLocationMessage(state: Draft<MessagesModuleModuleStroe>, action: Action<Message>) {
  state.locationMessage = action.payload
}
