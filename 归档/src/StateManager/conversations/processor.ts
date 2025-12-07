import { Conversation, parseConversationId } from "~/entities"
import { bizClient } from "~/services/java/clients"
import {
  getConversationsCount,
  setDefaultTranslateConfig,
  updateConversation,
  updateConversationUnread,
} from "~/StateManager"
import { customDispatchEventWithParams, customEvents, EntityId, getOneSyncTime, upsertOneSyncTime } from "~/utils"
import { updateOneConversation } from "~/utils/conversations"
import { markCounted, uncountIfPresent } from "~/utils/seen-window"

import { conversationModule, MessageTranslateConfig } from "./conversationModule"

const conversationUpdateQueues = new Map<string, Promise<void>>()

/**
 * 根据 ID 获取单个会话
 */
export const getConversationsById = (id?: EntityId | undefined): Conversation | undefined =>
  id ? conversationModule.getState().conversations[id] : undefined

// 查询当前状态管理存储的所有会话
export const getConversations = (): Conversation[] => {
  return Object.values(conversationModule.getState().conversations)
}
/**
 * 根据 会话ID 获取此会话中消息引用id
 */
export const getQuotedIdByConversationsId = (id?: EntityId | undefined): EntityId | undefined =>
  id ? conversationModule.getState().conversationQuotedId[id] : undefined

/**
 * 获取当前会话 ID
 */
export const getCurrentConversationId = (): EntityId | undefined => {
  return conversationModule.getState().currentId
}

/**
 * 获取当前会话
 */
export const getCurrentConversation = (): Conversation | undefined => {
  const currentId = conversationModule.getState().currentId

  if (!currentId) return undefined

  return conversationModule.getState().conversations[currentId]
}

// 保存翻译的默认配置
export function saveDefaultTranslateConfig(payload: MessageTranslateConfig) {
  conversationModule.dispatch(setDefaultTranslateConfig(payload))
}

export function getTranslateConfigByConversationId(targetId: EntityId): MessageTranslateConfig | undefined {
  return (
    conversationModule.getState().conversationTranslateConfigMap[targetId] ||
    conversationModule.getState().defaultTranslateConfig ||
    undefined
  )
}

export function getContentTranslateConfigByConversationId(conversationId: EntityId, isSendTranslate?: boolean) {
  const [, targetId] = parseConversationId(conversationId)
  const translateConfig = getTranslateConfigByConversationId(targetId)

  if (!translateConfig) return undefined

  const targetLang = isSendTranslate ? translateConfig.targetLang : translateConfig.receiveTargetLang
  const channel = isSendTranslate ? translateConfig.channel : translateConfig.receiveChannel
  const isAutoTranslate = isSendTranslate ? translateConfig.translateSwitch : translateConfig.receiveTranslateSwitch

  if (!targetLang || !channel) return undefined

  return { targetLang, channel, isAutoTranslate }
}

// 关闭当前会话 的自动翻译
export async function closeAutoTranslateConfig(conversationId: EntityId) {
  const [_, targetId] = parseConversationId(conversationId)
  const translateConfig = getTranslateConfigByConversationId(targetId)

  if (!translateConfig) return

  if (translateConfig.translateSwitch || translateConfig.receiveTranslateSwitch) {
    try {
      await bizClient.rawTranslate.uploadTranslateConfig({
        ...translateConfig,
        translateSwitch: 0,
        receiveTranslateSwitch: 0,
      })
    } catch (e: any) {
      console.log(e)
    }
  }
}

// 设置列表最新更新时间
export function setConversationDBsListSyncTime(syncTime: string) {
  return upsertOneSyncTime("conversationDB", syncTime)
}

// 获取 本地数据最后更新时间
export async function getConversationListUpdateTime(): Promise<string | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    return await getOneSyncTime("conversationDB")
  }
}

// 删除 useDetailedConversations，内存放的会话
export async function deleteConversationById(id: EntityId) {
  customDispatchEventWithParams(customEvents.DELETE_CONVERSATION_ITEM, id)
}

// 更新会话
// export async function updateConversationDB(
//   id: EntityId,
//   properties: Partial<Conversation>,
//   isAddUnreadCount?: boolean,
// ) {
//   const conversationKey = String(id)

//   const runUpdate = async () => {
//     let conversation = await getConversationDBById(conversationKey)

//     // 若没有，证明本地无此数据，不需要更新，应该使用创建
//     if (!conversation) return

//     if (isAddUnreadCount) {
//       if (properties.latestMessageTimestamp && conversation.latestMessageTimestamp) {
//         const num = conversation.latestMessageTimestamp - properties.latestMessageTimestamp

//         if (num > 0) return
//       }

//       let unreadCount = Number(conversation?.unreadCount || 0)

//       if (conversation?.latestMessageId !== properties?.latestMessageId) {
//         unreadCount = unreadCount + Number(properties?.unreadCount || 0)
//       }

//       conversation = {
//         ...conversation,
//         ...properties,
//         unreadCount,
//       }
//     } else {
//       conversation = { ...conversation, ...properties }
//     }

//     try {
//       conversationModule.dispatch(updateConversation(id, conversation))
//       // 更新本地会话信息
//       await updateOneConversation({ ...conversation, id: conversationKey })
//       // 重新计算总未读数
//       getConversationUnread()
//     } catch (e) {
//       console.log(e)
//     }
//   }

//   const lastTask = conversationUpdateQueues.get(conversationKey) ?? Promise.resolve()
//   const currentTask = lastTask
//     .catch(() => undefined)
//     .then(runUpdate)
//     .finally(() => {
//       if (conversationUpdateQueues.get(conversationKey) === currentTask) {
//         conversationUpdateQueues.delete(conversationKey)
//       }
//     })

//   conversationUpdateQueues.set(conversationKey, currentTask)

//   return currentTask
// }

export async function updateConversationDB(
  id: EntityId,
  properties: Partial<Conversation>,
  isAddUnreadCount?: boolean,
) {
  const conversationKey = String(id)

  const runUpdate = async () => {
    let conversation = await getConversationDBById(conversationKey)

    if (!conversation) return

    const incomingId = properties.latestMessageId ?? null
    const incomingTs = properties.latestMessageTimestamp ?? null
    const delta = Number(properties?.unreadCount ?? 0)

    if (isAddUnreadCount) {
      let unreadCount = Number(conversation?.unreadCount || 0)

      if (delta > 0) {
        if (markCounted(conversationKey, incomingId)) {
          unreadCount = unreadCount + delta
        }
      } else if (delta < 0) {
        if (uncountIfPresent(conversationKey, incomingId)) {
          unreadCount = Math.max(0, unreadCount + delta)
        }
      }

      let latestMessageId = conversation.latestMessageId
      let latestMessageTimestamp = conversation.latestMessageTimestamp

      const isNewer =
        (incomingTs && !latestMessageTimestamp) ||
        (incomingTs && latestMessageTimestamp && incomingTs > latestMessageTimestamp)

      if (isNewer && incomingId) {
        latestMessageId = incomingId
        latestMessageTimestamp = incomingTs
      }

      conversation = {
        ...conversation,
        latestMessageId,
        latestMessageTimestamp,
        unreadCount,
      }

      console.log("[UnreadDebug:update:afterAdd]", {
        conversationKey,
        latestMessageId,
        unreadCount,
      })
    } else {
      conversation = { ...conversation, ...properties }
    }

    try {
      // 通知前端 store
      conversationModule.dispatch(updateConversation(id, conversation))
      // 落本地库
      await updateOneConversation({ ...conversation, id: conversationKey })
      getConversationUnread()
    } catch (e) {
      console.log(e)
    }
  }

  const lastTask = conversationUpdateQueues.get(conversationKey) ?? Promise.resolve()
  const currentTask = lastTask
    .catch(() => undefined)
    .then(runUpdate)
    .finally(() => {
      if (conversationUpdateQueues.get(conversationKey) === currentTask) {
        conversationUpdateQueues.delete(conversationKey)
      }
    })

  conversationUpdateQueues.set(conversationKey, currentTask)

  return currentTask
}

// 获取会话
export async function getConversationDBById(id: EntityId): Promise<Conversation | undefined> {
  try {
    let result = conversationModule.getState().conversations[id]

    if (!result) {
      result = await window.__ELECTRON_CONTEXT_DB_BRIDGE__?.getConversationsById(String(id))
    }

    return result
  } catch (e) {
    return undefined
  }
}

// 查询会话未读总数，更新到状态管理
export async function getConversationUnread() {
  try {
    const result = await getConversationsCount()

    updateConversationAllUnReadNum(result)
  } catch (e) {
    console.log(e)
  }
}

// 更新会话总未读数
export function updateConversationAllUnReadNum(num: number) {
  conversationModule.dispatch(updateConversationUnread(num))
}

// 设置会话清空未读数时间列表
// export async function setStateConversationReadList() {
//   try {
//     const result = await getAllConversationRead({ pageNumber: 1 })
//
//     conversationModule.dispatch(setConversationReadList(result))
//   } catch (e) {
//     console.log(e)
//   }
// }
