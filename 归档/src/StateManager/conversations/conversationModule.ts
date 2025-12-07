import { EntityId } from "@reduxjs/toolkit"
import { Draft } from "immer"
import { useCallback, useEffect, useState } from "react"

import { Conversation } from "~/entities"
import { DiscoverPageItem } from "~/services/java/biz-sdk/FriendService"

import { Action, Store } from "../store"

import { conversationReducer } from "./reducer"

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

export type SetConversationQuotedId = { conversationId: EntityId; quotedId?: EntityId }

/**
 * Conversation 模块的状态类型定义
 */
export type ConversationModuleStroe = {
  conversations: Record<EntityId, Conversation>
  conversationsUnread: number
  conversationQuotedId: Record<EntityId, EntityId>
  currentId?: EntityId
  conversationTranslateConfigMap: Record<EntityId, MessageTranslateConfig> // 所有会话的翻译配置，Map 数据类型，key 为会话 targetId
  // 翻译的默认配置
  defaultTranslateConfig?: MessageTranslateConfig
  unReadNum: number
  conversationListUpdateTime?: number // 每次数据存储后的更新时间，此时间不具备其他价值，只做会话列表，更新触发使用
  // conversationReadList: ConversationReadItemType[] // 会话本地清空已读数时间
  discoverPageList: DiscoverPageItem[]
}

export class ConversationModule {
  private store: Store<ConversationModuleStroe>

  constructor() {
    // 初始化 ConversationModuleStroe 的 store
    this.store = new Store<ConversationModuleStroe>(
      {
        conversations: {},
        conversationsUnread: 0,
        conversationQuotedId: {},
        currentId: undefined,
        conversationTranslateConfigMap: {},
        unReadNum: 0,
        // conversationReadList: [],
        discoverPageList: [],
      },
      this.reducer,
    )
  }

  /**
   * reducer 函数，处理不同的 action 类型
   */
  private reducer(state: Draft<ConversationModuleStroe>, action: Action): void {
    conversationReducer(state, action)
  }

  /**
   * 获取当前状态
   */
  getState(): ConversationModuleStroe {
    return this.store.getState()
  }

  /**
   * 订阅状态变化
   */
  subscribe(listener: (state: ConversationModuleStroe) => void): () => void {
    return this.store.subscribe(listener)
  }

  /**
   * 分发 action
   */
  dispatch(action: Action): void {
    this.store.dispatch(action)
  }

  /**
   * 重置 当前所有状态
   */
  resetState(): void {
    this.store.resetState()
  }
}

/**
 * Conversation 模块的实例
 */
export const conversationModule = new ConversationModule()

export const useConversationModel = <T extends keyof ConversationModuleStroe>(name: T): ConversationModuleStroe[T] => {
  useConversationSubscript(name)

  return conversationModule.getState()[name]
}
// const test = useSyncExternalStore()

export const useConversationSubscript = <T extends keyof ConversationModuleStroe>(
  name: T,
): ConversationModuleStroe[T] => {
  const [, setUpdate] = useState(0)

  const update = useCallback(() => {
    setUpdate((prevUpdate) => prevUpdate + 1)
  }, [setUpdate])

  useEffect(() => {
    const unsubscribe = conversationModule.subscribe(update)

    return () => {
      unsubscribe()
    }
  }, [update])

  return conversationModule.getState()[name]
}
