import { EntityId } from "@reduxjs/toolkit"
import { Draft } from "immer"
import { useCallback, useEffect, useState } from "react"

import { Message, TranslateMessageMap } from "~/entities"

import { Action, Store } from "../store"

import { messagesReducer } from "."

/**
 * Group 模块的状态类型定义
 */
export type MessagesModuleModuleStroe = {
  messageQueue: Record<EntityId, number> // 消息队列
  messageMap: Record<EntityId, Message> // 消息映射
  translateMessageMap: TranslateMessageMap // 此消息的翻译
  conversationMessages: Record<EntityId, Record<EntityId, Message>>
  currentConversationMessageToTal: Record<EntityId, { total: number }>
  rawGroupLastFileQueue: Record<EntityId, number>
  locationMessage?: Message
  conversationMessagesUpdateTime?: number // 每次数据存储后的更新时间，此时间不具备其他价值，只做消息列表，更新触发使用
}

export class MessagesModule {
  private store: Store<MessagesModuleModuleStroe>

  constructor() {
    // 初始化 MessagesModuleModuleStroe 的 store
    this.store = new Store<MessagesModuleModuleStroe>(
      {
        messageQueue: {},
        messageMap: {},
        translateMessageMap: {},
        conversationMessages: {},
        currentConversationMessageToTal: {},
        rawGroupLastFileQueue: {},
        locationMessage: undefined,
      },
      this.reducer,
    )
  }

  /**
   * reducer 函数，处理不同的 action 类型
   */
  private reducer(state: Draft<MessagesModuleModuleStroe>, action: Action): void {
    // 调用导入的 messagesReducer
    messagesReducer(state, action)
  }

  /**
   * 获取当前状态
   */
  getState(): MessagesModuleModuleStroe {
    return this.store.getState()
  }

  /**
   * 订阅状态变化
   */
  subscribe(listener: (state: MessagesModuleModuleStroe) => void): () => void {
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
 * Messages 模块的实例。
 */
export const messagesModule = new MessagesModule()

/**
 * 自定义 Hook 用于订阅 Messages 模块的状态。
 *
 * @template T - Messages 模块状态的键。
 * @param {T} name - 要订阅的状态键。
 *
 * @returns {MessagesModuleModuleStroe[T]} 订阅的状态。
 */
export const useMessageSubscript = <T extends keyof MessagesModuleModuleStroe>(
  name: T,
): MessagesModuleModuleStroe[T] => {
  const [, setUpdate] = useState(0)

  const update = useCallback(() => {
    setUpdate((prevUpdate) => prevUpdate + 1)
  }, [])

  useEffect(() => {
    const unsubscribe = messagesModule.subscribe(update)

    return () => {
      unsubscribe()
    }
  }, [update])

  return messagesModule.getState()[name]
}

/**
 * 自定义 Hook 用于获取 Messages 模块的状态。
 *
 * @template T - Messages 模块状态的键。
 * @param {T} name - 要获取的状态键。
 *
 * @returns {MessagesModuleModuleStroe[T]} 获取的状态。
 */
export const useMessageModel = <T extends keyof MessagesModuleModuleStroe>(name: T): MessagesModuleModuleStroe[T] => {
  useMessageSubscript(name)

  return messagesModule.getState()[name]
}
