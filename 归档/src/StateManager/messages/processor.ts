import { Draft } from "immer"
import { isObject, isUndefined, keyBy, merge, mergeWith, omitBy } from "lodash"
import Storage from "store"

import { CommonMessageType, Message, parseConversationIdFromACKMessageId, TranslateMessage } from "~/entities"
import { AtMessageObject } from "~/proto"
import { TranslationConfig } from "~/services/java/biz-sdk/TranslateService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import {
  clearSpecificPeopleConversation,
  closeAutoTranslateConfig,
  getContentTranslateConfigByConversationId,
  MessagesModuleModuleStroe,
  popupModule,
  queryUserRoleConfig,
  setTranslationAccountModal,
  TranslationAccountEnum,
  updateConversationDB,
  updateTranslateMessage,
} from "~/StateManager"
import { getMessageByIdDB } from "~/StateManager/Init/loadMessage"
import { getTranslateMessagesDatabase } from "~/thunks/translateMessages"
import { encrypt, EntityId, extractTEXTContentEmojiANDAt } from "~/utils"

import {
  clearMessageConversation,
  deleteEnqueueMessage,
  enqueueMessage,
  setConversationMessages,
  setLocationMessage,
  updateMessage,
} from "./actions"
import { messagesModule } from "./messageModule"

/**
 * 通过消息的 ID 获取消息对象。
 *
 * @param {EntityId} id - 要获取的消息的 ID。
 * @returns {Message} 消息对象。
 */
export const getMessageById = (id?: EntityId): Message | undefined =>
  id ? messagesModule.getState().messageMap[id] : undefined

export const getMessageByQueueId = (queueId: EntityId): Message | undefined => {
  const conversationId = parseConversationIdFromACKMessageId(queueId)

  if (conversationId) {
    return messagesModule.getState().conversationMessages[conversationId]?.[queueId]
  }

  return undefined
}

/**
 * 将消息添加到消息队列并进行相应更新。
 * 1. 队列消息不在存储在本地，
 * 2. 消息实体,存放在 ConversationMessages 中，
 *
 * @param {Message} message 要添加到消息队列的消息。
 */
export const enqueueSendMessage = (message: Message) => {
  const { id: queueId, timestamp, conversationId } = message
  // 更新会话信息
  updateConversationDB(conversationId, {
    latestMessageTimestamp: timestamp,
    latestMessageId: queueId,
  })

  // 将消息添加到消息模块的队列
  messagesModule.dispatch(enqueueMessage(message))

  // 更新消息数据库
  // void getMessagesDatabase()?.setOne(message)

  updateConversationMessage(conversationId, { [message.id]: message })
  // messagesModule.dispatch(setConversationMessages(conversationId, { [message.id]: message }))
  // void getConversationMessageDatabase()?.upsertOne({ id: conversationId, [message.id]: message })
}

/**
 * 从消息队列中移除消息并进行相应更新。
 *
 *
 * @param {EntityId} queueId 消息队列中的消息标识。
 * @param {EntityId} messageId 要移除的消息标识。
 * @param {number} timestamp 消息的时间戳。
 */
export const rawDequeueMessage = ({
  queueId,
  messageId,
  timestamp,
}: {
  queueId: EntityId
  messageId: EntityId
  timestamp?: number
}) => {
  // 更新消息数据库
  const conversationId = parseConversationIdFromACKMessageId(queueId)
  // 更新消息模块中的消息 走到这一步的一定为发送成功的消息 messageFailed 重置为0
  messagesModule.dispatch(
    updateMessage({
      id: queueId,
      properties: omitBy({ id: queueId, ackMsgId: messageId, timestamp, messageFailed: 0 }, isUndefined),
      conversationId,
    }),
  )
  // 从消息队列中删除消息
  messagesModule.dispatch(deleteEnqueueMessage(queueId))
}

export function messageChangeStatus(params: Partial<TranslateMessage>, messageId: EntityId) {
  const {
    loading = false,
    errorStatus = false,
    translateContent = "",
    isAutomaticTranslation,
    showStatus = true,
  } = params
  const translation = {
    messageId,
    translateContent,
    showStatus,
    isAutomaticTranslation,
  }
  messagesModule.dispatch(updateTranslateMessage({ loading, errorStatus, ...translation }))

  if (!loading) {
    // @ts-ignore
    getTranslateMessagesDatabase()?.setOne({ id: undefined, errorStatus, ...translation })
  }

  // const promiseResult = getTranslateMessagesDatabase()?.getAll()
  writeTranslation({ ...translation })
}

export async function writeTranslation(translation: {
  messageId: any
  translateContent?: string
  showStatus?: boolean
  isAutomaticTranslation?: boolean | undefined
}) {
  const res = (await getTranslateMessagesDatabase()?.getAll()) as any[]

  if (window.__ELECTRON_CONTEXT_BRIDGE__) {
    const translationMerege = mergeWith(
      keyBy(res, "messageId"),
      keyBy([translation], "messageId"),
      (objValue, srcValue) => {
        if (isObject(objValue)) {
          return merge(objValue, srcValue)
        }
      },
    )
    const corporateNumber = Storage.get("CORPORATE_NUMBER")
    window.__ELECTRON_CONTEXT_BRIDGE__.writeFile({
      folderPath: `/userMessageData/${corporateNumber}`,
      filePath: `${encrypt(session.userId)}.json`, // 获取翻译信息
      fileContent: encrypt(JSON.stringify(translationMerege)),
    })
  }
}

export async function translationText(
  message: AtMessageObject,
  messageId: EntityId,
  translate: TranslationConfig,
  isAutomaticTranslation?: boolean,
) {
  isAutomaticTranslation = !!isAutomaticTranslation
  try {
    messageChangeStatus({ loading: true }, messageId)
    const { content, atRecord, testBrackets, emoji } = extractTEXTContentEmojiANDAt(message)

    const translateContent = !/^\s*$/g.test(content) ? await bizClient.translate.translateText(content, translate) : ""
    const text = [translateContent, ...testBrackets, ...emoji, ...atRecord].join(" ")
    messageChangeStatus({ translateContent: text, isAutomaticTranslation }, messageId)

    return text
  } catch (error: any) {
    messageChangeStatus({ errorStatus: true, isAutomaticTranslation }, messageId)

    if (error?.code === 40422) {
      popupModule.dispatch(setTranslationAccountModal(TranslationAccountEnum.Layer))
      // 字符不足时自动关闭当前会话的发送自动翻译
      const messageObj = message as unknown as CommonMessageType

      if (messageObj.conversationId) {
        closeAutoTranslateConfig(messageObj.conversationId)
      }
    }

    throw error
  }
}

export async function sendBeforeTranslateMessage(messageId: EntityId) {
  const isShowTranslation = queryUserRoleConfig("translation_switch")

  if (!isShowTranslation) return

  const conversationId = parseConversationIdFromACKMessageId(messageId)
  const message = await getMessageByIdDB(messageId, conversationId)

  if (!message) return

  const { type } = message

  if (!["TEXT", "AT"].includes(type)) return

  const translateConfig = getContentTranslateConfigByConversationId(conversationId, true)

  if (!translateConfig || !translateConfig.isAutoTranslate) return

  const { targetLang: translationLanguage, channel: translationChannel } = translateConfig

  try {
    return await translationText(
      message as AtMessageObject,
      messageId,
      {
        translationLanguage,
        translationChannel,
      },
      true,
    )
  } catch (e) {
    return Promise.reject(e)
  }
}

export const getMessagesQueueById = (id: EntityId) => messagesModule.getState().messageQueue[id]

// 消息发送成功后 更新messageId
export function handleUpdateTranslateMessageId(
  state: Draft<MessagesModuleModuleStroe>,
  payload: {
    newId: EntityId
    messageId: EntityId
  },
) {
  const { newId, messageId } = payload
  const translateMessage = state.translateMessageMap[messageId]

  // 有些消息，没有翻译，不需要更新
  if (translateMessage) {
    const translation = { ...state.translateMessageMap[messageId], messageId: newId }
    state.translateMessageMap[newId] = translation
    // @ts-ignore
    void getTranslateMessagesDatabase()?.setOne({ id: undefined, ...translation })

    delete state.translateMessageMap[messageId]
    void getTranslateMessagesDatabase()?.removeOne(messageId)
  }
}

export async function getTranslateMessageById(id: EntityId) {
  let translation = id ? messagesModule.getState().translateMessageMap[id] : undefined

  if (!translation) {
    translation = await getTranslateMessagesDatabase()?.getById(id)
  }

  return translation
}

// 获取当前群会话的消息Map
export const getMessageAll = () => messagesModule.getState().messageMap

// 清空消息
export async function clearConversationMessages({
  conversationId,
  timestamp,
}: {
  conversationId: string
  timestamp?: number
}) {
  messagesModule.dispatch(clearMessageConversation({ conversationId, timestamp }))
}

// 移除群聊后清空群内所有消息
export async function deleteCurMessage(id: string) {
  clearConversationMessages({ conversationId: `GROUP-${id}` })
}

export async function getConversationMessage(conversationId: EntityId, messageId: EntityId) {
  return messagesModule.getState().conversationMessages[conversationId]?.[messageId]
}

// 设置会话定位消息
export const updateLocationMessage = (message?: Message) => {
  messagesModule.dispatch(setLocationMessage(message))
}

// 更新当前会话消息
export const updateConversationMessage = (conversationId: EntityId, messagesObj: Record<EntityId, Message>) => {
  messagesModule.dispatch(setConversationMessages(conversationId, messagesObj))
}

// 清空当前会话消息缓存
export const deleteStateConversationMessages = (conversationId: EntityId) => {
  messagesModule.dispatch(clearMessageConversation({ conversationId, isOnlyClearState: true }))
}

// 根据用户id 和 群id 清除 会话中此用户发送的消息
export const groupDeleteFromUsersMessage = (userIds: EntityId[], conversationId: EntityId) => {
  if (!userIds.length || !conversationId) {
    return
  }

  const { conversationMessages } = messagesModule.getState()
  const curConversationMessages = conversationMessages[conversationId]
  const filteredData: Record<EntityId, Message> = {}
  const removeKey: string[] = []
  console.log("准备删除的总列表", curConversationMessages)

  if (curConversationMessages && userIds.length) {
    userIds.forEach((userId: EntityId) => {
      Object.keys(curConversationMessages).forEach((key) => {
        if (curConversationMessages[key].fromUserId === userId) {
          removeKey.push(key)
          filteredData[key] = curConversationMessages[key]
        }
      })
    })
  }

  console.log("需要删除的列表", filteredData)

  messagesModule.dispatch(
    clearSpecificPeopleConversation({
      conversationId: conversationId,
      selectId: removeKey,
      filteredData,
    }),
  )
}
