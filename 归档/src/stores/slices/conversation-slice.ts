import { create, StateCreator } from "zustand"

import { DEFAULT_FRIEND_ID } from "~/constant"
import type { Conversation } from "~/entities"
import type { DiscoverPageItem } from "~/services/java/biz-sdk/FriendService"
import { EntityId } from "~/utils"

export type MessageTranslateConfig = {
  channel?: string
  channelName?: string
  targetLang?: string
  targetLangName?: string
  level: number // 1为会话级别
  dialogId: EntityId // 会话的 targetId
  id?: number // 此id为数据id，新增没有，老数据有
  translateSwitch: 0 | 1 // 是否开启发送翻译
  receiveTranslateSwitch: 0 | 1
  userUid: string
  receiveChannel?: string
  receiveChannelName?: string
  receiveTargetLang?: string
  receiveTargetLangName?: string
}

const isSameForList = (a: Conversation, b: Conversation) =>
  a.latestMessageTimestamp === b.latestMessageTimestamp &&
  a.unreadCount === b.unreadCount &&
  a.readTag === b.readTag &&
  a.pinnedTime === b.pinnedTime &&
  a.name === b.name &&
  a.avatar === b.avatar

export type ConversationStore = {
  conversations: Record<EntityId, Conversation>
  conversationsUnread: number
  conversationQuotedId: Record<EntityId, EntityId>
  currentConversationId?: EntityId
  conversationTranslateConfigMap: Record<EntityId, MessageTranslateConfig>
  unReadNum: number
  conversationListUpdateTime?: number
  discoverPageList: DiscoverPageItem[]

  // // 方法
  setCurrentConversationId: (id?: EntityId) => void
  setConversations: (convs: Conversation[]) => void
  mergeConversations: (convs: Conversation[]) => void
  // addConversation: (id: EntityId, conv: Conversation) => void
  // removeConversation: (id: EntityId) => void
  // setConversationQuotedId: (conversationId: EntityId, quotedId?: EntityId) => void
  // setTranslateConfig: (conversationId: EntityId, cfg: MessageTranslateConfig) => void
  // setDiscoverPageList: (list: DiscoverPageItem[]) => void
  // increaseUnread: (delta?: number) => void
  // clearUnread: () => void
  // reset: () => void
}

const initialState: Omit<
  ConversationStore,
  | "setCurrentConversationId"
  | "setConversations"
  | "mergeConversations"
  | "addConversation"
  | "removeConversation"
  | "setConversationQuotedId"
  | "setTranslateConfig"
  | "setDiscoverPageList"
  | "increaseUnread"
  | "clearUnread"
  | "reset"
> = {
  conversations: {},
  conversationsUnread: 0,
  conversationQuotedId: {},
  currentConversationId: undefined,
  conversationTranslateConfigMap: {},
  unReadNum: 0,
  conversationListUpdateTime: undefined,
  discoverPageList: [],
}

export const createConverSationSlice: StateCreator<ConversationStore, [], []> = (set) => ({
  ...initialState,

  // 设置当前会话 ID
  setCurrentConversationId: (id) => set({ currentConversationId: id }),

  // 设置会话列表
  setConversations: (convs) =>
    set((state) => ({
      conversations: Object.fromEntries(convs.map((c) => [c.id, c])),
      conversationListUpdateTime: Date.now(),
    })),
  mergeConversations: (list) =>
    set((state) => {
      if (!list?.length) return {}

      let changed = false
      const next: Record<EntityId, Conversation> = { ...state.conversations }

      for (const item of list) {
        const prev = next[item.id]

        if (!prev) {
          next[item.id] = item
          changed = true
        } else if (!isSameForList(prev, item)) {
          next[item.id] = item
          changed = true
        }
      }

      if (!changed) return {}

      return {
        conversations: next,
        conversationListUpdateTime: Date.now(),
      }
    }),
})

//   mergeConversations: () =>set(()=>({
// for (const item of datas) {
//       if (item.targetId === DEFAULT_FRIEND_ID.MASS_MAILING_ASSISTANT && !groupHairAssistant?.configValue) {
//         continue
//       }

//       const existingItem = newState.get(item.id)

//       if (
//         !existingItem ||
//         existingItem.latestMessageTimestamp !== item.latestMessageTimestamp ||
//         existingItem.unreadCount !== item.unreadCount ||
//         existingItem.readTag !== item.readTag ||
//         existingItem.pinnedTime !== item.pinnedTime ||
//         existingItem.name !== item.name ||
//         existingItem.avatar !== item.avatar
//       ) {
//         newState.set(item.id, item)
//         hasChanges = true
//       }
//     }
//   }))
// const newState = new Map(prevState)
// let hasChanges = false

// return hasChanges ? newState : prevState
// },

// // 添加会话
// addConversation: (id, conv) =>
//   set((state) => ({
//     conversations: { ...state.conversations, [id]: conv },
//     conversationListUpdateTime: Date.now(),
//   })),

// // 删除会话
// removeConversation: (id) =>
//   set((state) => {
//     const { [id]: _, ...rest } = state.conversations

//     return {
//       conversations: rest,
//       conversationListUpdateTime: Date.now(),
//     }
//   }),

// setConversationQuotedId: (conversationId, quotedId) =>
//   set((state) => ({
//     conversationQuotedId: quotedId
//       ? { ...state.conversationQuotedId, [conversationId]: quotedId }
//       : Object.fromEntries(
//           Object.entries(state.conversationQuotedId).filter(([cid]) => cid !== conversationId.toString()),
//         ),
//   })),

// setTranslateConfig: (conversationId, cfg) =>
//   set((state) => ({
//     conversationTranslateConfigMap: {
//       ...state.conversationTranslateConfigMap,
//       [conversationId]: cfg,
//     },
//   })),

// setDiscoverPageList: (list) => set({ discoverPageList: list }),

// increaseUnread: (delta = 1) => set((state) => ({ unReadNum: state.unReadNum + delta })),

// clearUnread: () => set({ unReadNum: 0 }),

// reset: () => set({ ...initialState }),
