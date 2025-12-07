import { useCallback, useEffect, useRef, useState } from "react"

import { isZiDebugConversations } from "~/utils/debug"

import { conversationModule, ConversationModuleStroe } from "../conversations/conversationModule"
/**
 * 带状态的模块类型。
 * @template T - 模块状态类型。
 */
type ModuleWithState<T> = {
  /** 根据名称获取状态 */
  getState(): T

  /** 订阅状态变化，返回取消订阅的函数 */
  subscribe(listener: (state: T) => void): () => void
}

/**
 * 使用精确的状态选择器，只有选中的状态片段变化时才重新渲染
 *
 * @template T - 选择器返回值的类型
 * @param selector - 状态选择器函数
 * @param equalityFn - 可选的相等性比较函数，默认使用浅比较
 * @returns 返回所选择的状态片段
 */
export const useConversationSelector = <T>(
  selector: (state: ConversationModuleStroe) => T,
  equalityFn?: (prev: T, next: T) => boolean,
): T => {
  const [selectedState, setSelectedState] = useState(() => selector(conversationModule.getState()))
  const prevStateRef = useRef(selectedState)

  const defaultEqualityFn = useCallback((prev: T, next: T) => prev === next, [])
  const isEqual = equalityFn || defaultEqualityFn

  useEffect(() => {
    const unsubscribe = conversationModule.subscribe((state) => {
      const nextState = selector(state)

      if (!isEqual(prevStateRef.current, nextState)) {
        prevStateRef.current = nextState
        setSelectedState(nextState)
      }
    })

    return unsubscribe
  }, [selector, isEqual])

  return selectedState
}

/**
 * 专门用于conversations列表的选择器，包含深度比较逻辑
 */
export const useConversationsState = () => {
  return useConversationSelector(
    (state) => state.conversations,
    (prev, next) => {
      // 浅比较conversations对象的引用
      if (prev === next) return true

      // 如果对象不同，进一步检查关键字段是否真正发生变化
      const prevKeys = Object.keys(prev)
      const nextKeys = Object.keys(next)

      if (prevKeys.length !== nextKeys.length) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-var-requires
          if (isZiDebugConversations && isZiDebugConversations()) {
            console.log("[useConversationsState] keys length changed", prevKeys.length, nextKeys.length)
          }
        } catch (e) {
          // ignore
        }

        return false
      }

      for (const key of prevKeys) {
        const prevConv = prev[key]
        const nextConv = next[key]
        const diff = []

        if (!nextConv) {
          diff.push("missing nextConv")

          return false
        }

        if (prevConv.latestMessageTimestamp !== nextConv.latestMessageTimestamp) diff.push("latestMessageTimestamp")

        if (prevConv.unreadCount !== nextConv.unreadCount) diff.push("unreadCount")

        if (prevConv.readTag !== nextConv.readTag) diff.push("readTag")

        if (prevConv.pinnedTime !== nextConv.pinnedTime) diff.push("pinnedTime")

        if (prevConv.name !== nextConv.name) diff.push("name")

        if (prevConv.avatar !== nextConv.avatar) diff.push("avatar")

        if (prevConv.latestMessageId !== nextConv.latestMessageId) diff.push("latestMessageId")

        if (JSON.stringify(prevConv.message) !== JSON.stringify(nextConv.message)) diff.push("message")

        if (diff.length) {
          try {
            // eslint-disable-next-line @typescript-eslint/no-var-requires
            if (isZiDebugConversations && isZiDebugConversations()) {
              console.log(`[useConversationsState] 会话 ${key} 字段变化:`, diff, {
                prev: prevConv,
                next: nextConv,
              })
            }
          } catch (e) {
            // ignore
          }

          return false
        }
      }

      return true
    },
  )
}

/**
 * 专门用于当前会话ID的选择器
 */
export const useCurrentConversationId = () => {
  return useConversationSelector((state) => state.currentId)
}

/**
 * 专门用于会话列表更新时间的选择器
 */
export const useConversationListUpdateTime = () => {
  return useConversationSelector((state) => state.conversationListUpdateTime)
}

/**
 * 专门用于未读消息总数的选择器
 */
export const useConversationUnread = () => {
  return useConversationSelector((state) => state.conversationsUnread)
}
