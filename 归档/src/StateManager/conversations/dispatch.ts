import { Draft, produce } from "immer"
import { isEqual } from "lodash"

import { Conversation } from "~/entities"
import { DiscoverPageItem } from "~/services/java/biz-sdk/FriendService"
import {
  deleteConversationById,
  deleteConversations,
  getConversationUnread,
  SetConversationQuotedId,
} from "~/StateManager"

import { Action } from "../store"

import { ConversationModuleStroe, MessageTranslateConfig } from "./conversationModule"

/**
 * 设置会话信息的处理函数
 *
 * @param {Draft<ConversationModuleStroe>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleSetConversation = (state: Draft<ConversationModuleStroe>, action: Action): void => {
  const newConversations = action.payload

  // 只有在实际发生变化时才更新
  if (!isEqual(state.conversations, newConversations)) {
    // ✅ 遍历新数据，更新或添加会话
    for (const [id, newConv] of Object.entries(newConversations)) {
      const oldConv = state.conversations[id]
      const newConvTyped = newConv as Conversation

      if (oldConv) {
        // ✅ 会话已存在，合并新旧数据，保留 drafts 和 message 字段
        state.conversations[id] = {
          ...newConvTyped,
          drafts: oldConv.drafts || newConvTyped.drafts,
          message: oldConv.message || newConvTyped.message,
        }
      } else {
        // ✅ 会话不存在，直接添加
        state.conversations[id] = newConvTyped
      }
    }
  }

  // 把当前打开会话 未读数 强制 改为 0
  const currentConversationId = state.currentId

  if (currentConversationId) {
    const currentConversation = state.conversations[currentConversationId]

    if (currentConversation && currentConversation.unreadCount !== 0) {
      currentConversation.unreadCount = 0
    }
  }
}
/**
 * 设置当前会话ID的处理函数
 *
 * @param {Draft<ConversationModuleStroe>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleSetCurrentConversationId = (state: Draft<ConversationModuleStroe>, action: Action): void => {
  state.currentId = action.payload
}

/**
 * 更新会话信息的处理函数
 *
 * @param {Draft<ConversationModuleStroe>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleUpdateConversation = (state: Draft<ConversationModuleStroe>, action: Action): void => {
  const { id, properties } = action.payload

  if (state.conversations[id]) {
    const existing = state.conversations[id]
    const hasChanges = Object.keys(properties).some((key) => (existing as any)[key] !== (properties as any)[key])

    if (hasChanges) {
      // 找到目标会话，更新指定属性
      state.conversations[id] = Object.assign({}, state.conversations[id], properties)
    }
  } else if (properties && properties.targetId && properties.type) {
    state.conversations[id] = properties
  } else {
    console.error("缺失异常数据:", properties)
  }
}

/**
 * 删除会话的处理函数
 *
 * @param {Draft<ConversationModuleStroe>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleDeleteConversation = async (state: Draft<ConversationModuleStroe>, action: Action) => {
  const { id } = action.payload

  if (state.conversations[id]) {
    delete state.conversations[id]
  }

  // 如果删除的是当前会话，也需要清除 currentId
  if (state.currentId === id) {
    state.currentId = undefined
  }

  deleteConversationById(id)
  await deleteConversations([id])
  getConversationUnread()
}

/**
 * 添加会话的处理函数
 *
 * @param {Draft<ConversationModuleStroe>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleAddConversation = (state: Draft<ConversationModuleStroe>, action: Action): void => {
  const { id } = action.payload

  state.conversations[id] = action.payload.conversation
}

/**
 * 清除会话的处理函数
 * 清掉状态管理中缓存的会话。在切回会话列表时，会从本地获取最新的
 *
 * @param {Draft<ConversationModuleStroe>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleClearConversation = (state: Draft<ConversationModuleStroe>, action: Action): void => {
  state.currentId = action.payload.id
  state.conversations = {}
}
export const handleDoubleMessage = (state: Draft<ConversationModuleStroe>): void => {
  state.unReadNum = state.unReadNum + 1
}

// 存储会话翻译的配置
export function handleSetSendMessageTranslateConfig(
  state: Draft<ConversationModuleStroe>,
  action: Action<MessageTranslateConfig[]>,
): void {
  const messageTranslateConfigs = action.payload

  if (!messageTranslateConfigs || !messageTranslateConfigs.length) return

  state.conversationTranslateConfigMap = produce(state.conversationTranslateConfigMap, (draft) => {
    messageTranslateConfigs.forEach((value) => {
      if (value) {
        draft[value.dialogId] = value
      }
    })
  })
}

// 保存翻译的默认配置
export function handleSetDefaultTranslateConfig(
  state: Draft<ConversationModuleStroe>,
  action: Action<MessageTranslateConfig>,
): void {
  state.defaultTranslateConfig = action.payload
}

// 设置会话列表增量更新的时间
export function handleSetConversationListUpdateTime(
  state: Draft<ConversationModuleStroe>,
  action: Action<number>,
): void {
  state.conversationListUpdateTime = action.payload
}

// 根据会话id设置message的饮用
export function handleSetConversationQuotedId(
  state: Draft<ConversationModuleStroe>,
  action: Action<SetConversationQuotedId>,
): void {
  if (!action.payload) return

  if (action.payload.quotedId) {
    state.conversationQuotedId[action.payload.conversationId] = action.payload.quotedId
  } else {
    delete state.conversationQuotedId[action.payload.conversationId]
  }
}

// 更新会话的未读总数
export function handleUpdateConversationUnread(state: Draft<ConversationModuleStroe>, action: Action<number>) {
  const unreadNum = action.payload || 0
  const data = { unread: 0, isFlashFrame: false }

  if (state.conversationsUnread < unreadNum) {
    data.unread = unreadNum
    data.isFlashFrame = true
  } else {
    data.unread = unreadNum
  }

  state.conversationsUnread = unreadNum
  window.__ELECTRON_CONTEXT_BRIDGE__?.showUnread(data)
}

export function handleSetDiscoverPageList(state: Draft<ConversationModuleStroe>, action: Action<DiscoverPageItem[]>) {
  state.discoverPageList = action.payload || []
}

// 设置会话清空未读数时间列表
// export function handleSetConversationReadList(
//   state: Draft<ConversationModuleStroe>,
//   action: Action<ConversationReadItemType[]>,
// ): void {
//   state.conversationReadList = action.payload || []
// }
