import _ from "lodash"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { ConversationListStatus } from "~/App/Panel/ConversationsPanel"
import { DEFAULT_FRIEND_ID } from "~/constant"
import type { Conversation, Message, MessageStatus } from "~/entities"
import { useSwitchConversation } from "~/hooks/useSwitchConversation"
import { session } from "~/session"
import {
  ConversationListPragma,
  conversationModule,
  getConversationUnread,
  getDBConversations,
  setConversations as setConversationsModel,
} from "~/StateManager"
import {
  useConversationListUpdateTime,
  useConversationsState,
  useCurrentConversationId,
} from "~/StateManager/hooks/useConversationSelector"
import { useAppStore } from "~/stores/slices"
import { customEvents, EntityId } from "~/utils"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

/**
 * 消息详情
 */
export type DetailedMessage = Message & { status?: MessageStatus }

/**
 * 返回会话详情列表
 *
 * @returns 会话详情列表
 */
export const useDetailedConversations = (listStatus: ConversationListStatus) => {
  const conversationListUpdateTime = useConversationListUpdateTime()
  const conversationModel = useConversationsState() // 使用新的选择器
  // const { conversations: conversationModel } = useAppStore()
  const currentConversationId = useCurrentConversationId()
  const switchConversation = useSwitchConversation()

  const [conversations, setConversations] = useState(new Map<EntityId, Conversation>())
  const [topConversations, setTopConversations] = useState(new Map<EntityId, Conversation>())

  const { roleConfig } = useCurrentRoleConfigById()
  const { groupHairAssistant, isShowFileAssistant } = roleConfig || ({} as unknown)

  // 使用 useCallback 缓存过滤函数
  const conversationsFilterFn = useCallback(
    (conversation: Conversation) => {
      const { targetId: conversationId } = conversation
      // 不展示文件助手
      const hideFileAssistant = !isShowFileAssistant?.configValue && conversationId === DEFAULT_FRIEND_ID.FILE_ASSISTANT

      // 不展示支付通知
      const hidePaymentNotice = !session.isShowWallet && conversationId === DEFAULT_FRIEND_ID.PAYMENT_NOTICE

      return !(hideFileAssistant || hidePaymentNotice)
    },
    [isShowFileAssistant?.configValue],
  )

  // 优化 memoization，使用稳定的依赖
  // 缓存上一次的对象引用，使用 ref 以便在多次渲染间保持稳定
  const _detailedConversationsCacheRef = useRef<Map<any, Conversation>>(new Map())
  const _prevDetailedConversationsArrayRef = useRef<Conversation[] | null>(null)
  const _prevTopConversationsArrayRef = useRef<Conversation[] | null>(null)

  const detailedConversations = useMemo(() => {
    // 构造排序后的列表，但只复用 per-id 对象引用，数组本身每次都新建，确保 props 能及时变化。
    const rawList = Array.from(conversations.values()).filter((item) => item && conversationsFilterFn(item))

    // console.log("rawList", rawList)
    rawList.sort((b, a) => {
      if (!a || !b) return 0

      return (a.latestMessageTimestamp || 0) - (b.latestMessageTimestamp || 0)
    })
    const cache: Map<any, Conversation> = _detailedConversationsCacheRef.current
    const resultList: Conversation[] = []
    for (const item of rawList) {
      // 双重保险：确保 item 存在
      if (!item) continue

      const prev = cache.get(item.id)
      const isSame =
        !!prev &&
        prev.latestMessageTimestamp === item.latestMessageTimestamp &&
        prev.latestMessageId === item.latestMessageId &&
        prev.unreadCount === item.unreadCount &&
        prev.pinnedTime === item.pinnedTime &&
        prev.readTag === item.readTag &&
        prev.name === item.name &&
        prev.avatar === item.avatar

      if (isSame) {
        resultList.push(prev)
      } else {
        cache.set(item.id, item)
        resultList.push(item)
      }
    }
    // 清理缓存中已不存在的 id，避免内存泄露
    const existingIds = new Set(rawList.filter((i) => i).map((i) => i.id))
    for (const key of Array.from(cache.keys())) {
      if (!existingIds.has(key)) cache.delete(key)
    }

    // 不再复用数组引用，确保每次都返回新数组
    return resultList
  }, [conversations, conversationsFilterFn])

  const detailedTopConversations = useMemo(() => {
    const list = Array.from(topConversations.values())
      .filter((item) => item && conversationsFilterFn(item))
      .sort((b, a) => {
        if (!a || !b) return 0

        return (a.pinnedTime || 0) - (b.pinnedTime || 0)
      })

    // 尝试复用上一次 top 列表引用：按 id 顺序比较
    const prevArray = _prevTopConversationsArrayRef.current

    if (prevArray && prevArray.length === list.length) {
      let same = true
      for (let i = 0; i < list.length; i++) {
        if (prevArray[i].id !== list[i].id) {
          same = false
          break
        }
      }

      if (same) return prevArray
    }

    _prevTopConversationsArrayRef.current = list

    return list
  }, [topConversations, conversationsFilterFn])

  // 使用 useRef 存储 debounced 函数，避免重复创建
  const getLocalDBConversationsRef = useRef<ReturnType<typeof _.debounce>>()
  const getLocalDBTopConversationsRef = useRef<ReturnType<typeof _.throttle>>()

  // 初始化 debounced 函数
  if (!getLocalDBConversationsRef.current) {
    getLocalDBConversationsRef.current = _.debounce(getConversations, 300)
  }

  if (!getLocalDBTopConversationsRef.current) {
    getLocalDBTopConversationsRef.current = _.throttle(getConversations, 800)
  }

  const getLocalDBConversations = getLocalDBConversationsRef.current
  const getLocalDBTopConversations = getLocalDBTopConversationsRef.current

  // 判断当前会话本地是否有此会话，不存在时，自动切换为空
  const judgeIsLocalHave = async () => {
    // 会话列表更新时，如果当前会话不存在，重置会话详情页
    if (!currentConversationId) {
      switchConversation(undefined)

      return
    }

    const localDBConversation = await getDBConversations({ ids: String(currentConversationId) })

    if (!localDBConversation || !localDBConversation.length) {
      switchConversation(undefined)
    }
  }

  useEffect(() => {
    window.addEventListener(customEvents.DELETE_CONVERSATION_ITEM, deleteConversation)

    return () => {
      window.removeEventListener(customEvents.DELETE_CONVERSATION_ITEM, deleteConversation)
    }
  }, [])

  useEffect(() => {
    if (conversationListUpdateTime) {
      getLocalDBTopConversations({ isTop: true })
      getLocalDBConversations({ size: 50 })
    }
  }, [conversationListUpdateTime])

  // 初始获取本地数据填充，状态树更新是合并到渲染列表到state上
  useEffect(() => {
    const currentConversationModel = Object.values(conversationModel)
    getLocalDBTopConversations({ isTop: true })

    // 会话列表更新时，如果当前会话不存在，重置会话详情页
    judgeIsLocalHave()

    if (!currentConversationModel.length) {
      getLocalDBConversations({ size: 50 }, true)
    } else {
      setConversations((prevState) => {
        // console.log(
        //   "mergeConversations(prevState, currentConversationModel)",
        //   mergeConversations(prevState, currentConversationModel),
        // )
        let newState = mergeConversations(prevState, currentConversationModel)

        // 如果是未读列表，过滤掉未读数为0的会话
        if (listStatus === ConversationListStatus.UNREAD) {
          const filteredState = new Map<EntityId, Conversation>()
          for (const [key, item] of newState) {
            const unreadCount = (item.readTag || 0) + (item.unreadCount || 0)

            if ((!!prevState.get(key) && item.id === currentConversationId) || unreadCount > 0) {
              filteredState.set(key, item)
            }
          }
          newState = filteredState
        }

        return newState
      })
    }

    getConversationUnread()
  }, [conversationModel, listStatus])

  // 删除会话
  const deleteConversation = async (customEvent: any) => {
    if (customEvent.detail) {
      const conversationId = customEvent.detail
      setConversations((prevState) => {
        prevState.delete(conversationId)

        return new Map(prevState)
      })
    }
  }

  const { setConversations: rawSetConversations } = useAppStore()
  async function getConversations(params: ConversationListPragma, isSyncModel?: boolean, isResetList?: boolean) {
    try {
      if (params.isTop) {
        getLocalDBTopConversations.cancel()
      }

      const dataParams: ConversationListPragma = {
        ...params,
      }

      if ("isAllUnread" in params) {
        // isAllUnread: params?.isAllUnread || listStatus === ConversationListStatus.UNREAD,
      } else if (!params.isTop) {
        dataParams.isAllUnread = listStatus === ConversationListStatus.UNREAD || undefined
      }

      // console.log("dataParams", dataParams, listStatus, params, isSyncModel, isResetList)

      const conversations = await getDBConversations(dataParams)

      if (!params.isTop && !conversations.length) return

      if (isResetList && !params.isTop) {
        setConversations(new Map())
      }

      if (isSyncModel) {
        conversationModule.dispatch(setConversationsModel(conversations))
        rawSetConversations(conversations)
      }

      if (!params.isTop) {
        if (!conversations.length) return

        setConversations((prevState) => {
          return mergeConversations(prevState, conversations)
        })
      } else {
        setTopConversations(() => {
          const newState = new Map()
          for (const item of conversations) {
            // 添加空值检查
            if (!item) continue

            newState.set(item.id, item)
          }

          return newState
        })
      }

      return conversations
    } catch (e) {
      console.log("获取会话列表失败", e)
    }
  }

  // 优化 mergeConversations 函数，使用 useCallback 缓存
  const mergeConversations = useCallback(
    (prevState: Map<EntityId, Conversation>, datas: Conversation[]) => {
      const newState = new Map(prevState)
      let hasChanges = false

      for (const item of datas) {
        // 添加对 item 的空值检查
        if (!item) {
          continue
        }

        if (item.targetId === DEFAULT_FRIEND_ID.MASS_MAILING_ASSISTANT && !groupHairAssistant?.configValue) {
          continue
        }

        const existingItem = newState.get(item.id)

        if (
          !existingItem ||
          existingItem.latestMessageTimestamp !== item.latestMessageTimestamp ||
          existingItem.latestMessageId !== item.latestMessageId ||
          existingItem.unreadCount !== item.unreadCount ||
          existingItem.readTag !== item.readTag ||
          existingItem.pinnedTime !== item.pinnedTime ||
          existingItem.name !== item.name ||
          existingItem.avatar !== item.avatar
        ) {
          newState.set(item.id, item)
          hasChanges = true
        }
      }

      return hasChanges ? newState : prevState
    },
    [groupHairAssistant?.configValue],
  )

  return {
    detailedConversations,
    topConversations: detailedTopConversations,
    getConversations,
  }
}
