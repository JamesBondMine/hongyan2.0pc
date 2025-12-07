import { produce } from "immer"
import { cloneDeep } from "lodash"
import { Dispatch, SetStateAction, createContext, useCallback, useEffect, useMemo, useRef, useState } from "react"

import { Conversation, Draftmessage, Group, Message, Timemessage, buildConversationId } from "~/entities"
import { CONVERSATION_TYPE, NullMessageType, TYPE_MESSAGE_MAPPING } from "~/proto"
import { FindGroupMessageParams, FindSingleMessageParams, MESSAGE_STATUS } from "~/services/java/biz-sdk/MessageService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { generateMessageBody, getConversationsDatabase, getMessagesDatabase, getSettingsDatabase } from "~/thunks"
import { messageSortFn } from "~/thunks/messages/utils"
import { EntityId, EntityUpdate } from "~/utils"
import { isZiDebugConversations } from "~/utils/debug"

export type ConversationContextType = {
  conversationsMap: Record<string, Conversation>
  currentConversation?: Conversation
  currentConversationId?: EntityId
  setCurrentConversationId?: (id: EntityId | undefined) => void
  conversationMessageMap: Record<string, Record<string, Message>>
  messageConversationMap: Record<string, EntityId>
  setConversationMessageMap?: Dispatch<SetStateAction<Record<string, Record<string, Message>>>>
  setMessageConversationMap?: Dispatch<SetStateAction<Record<string, EntityId>>>
  setConversationsMap?: Dispatch<SetStateAction<Record<string, Conversation>>>
  deleteConversation?: (conversationId: EntityId) => void
  messageMap: Record<string, Message>
  setMessageMap: Dispatch<SetStateAction<Record<string, Message>>>
  currentIndex: number
  setCurrentIndex?: (index: number) => void
  messagesQueue: Record<EntityId, number> // 消息 ID => 重试次数
  enqueueMessage?: (message: Message) => void // 消息 ID => 重试次数
  requeueMessage?: (id: EntityId) => void
  dequeueMessage?: (queueId: EntityId, messageId: EntityId, timestamp: number) => void
  markMessageFailed?: (id: EntityId, reason: number) => void

  fileMessagesQueue: Record<EntityId, boolean> // 消息 ID => 发送中（仅在发送中展示消息）
  enqueueFileMessage?: (message: Message) => void
  dispatchFileMessage?: (message: Message) => void
  dequeueFileMessage?: (message: Message) => void

  conversationsDrafts: Record<EntityId, string>
  dispatchConversationsDrafts: (message: Draftmessage) => void
  groupConversationsLastTimes: Record<EntityId, number>
  dispatchGroupConversationsLastTime: (time: Timemessage) => void

  loadSingleMessage?: (params: FindSingleMessageParams) => Promise<number>
  loadGroupMessage?: (params: FindGroupMessageParams) => Promise<number>

  friendOnlineStatusMap: Record<string, boolean>
  setFriendOnlineStatusMap?: Dispatch<SetStateAction<Record<string, boolean>>>
  clearCurrentUnreadCount?: (params: Conversation | undefined) => void

  deleteMessage?: (params: { id: EntityId; type: NullMessageType }) => void
  deleteMessages?: (params: EntityId[]) => void
  clearConversations?: () => void
  //   group
  groupMap: Record<EntityId, Group>
  setGroupMap?: Dispatch<SetStateAction<Record<EntityId, Group>>>
}
export const ConversationContext = createContext<ConversationContextType>({
  conversationsMap: {},
  currentIndex: 0,
  currentConversation: undefined,
  conversationMessageMap: {},
  messageConversationMap: {},
  messageMap: {},
  setMessageMap: () => {},
  messagesQueue: {},
  enqueueMessage: undefined,
  requeueMessage: undefined,
  fileMessagesQueue: {},
  dispatchConversationsDrafts: () => {},
  friendOnlineStatusMap: {},

  groupMap: {},
  dispatchGroupConversationsLastTime: () => {},
  conversationsDrafts: {},
  groupConversationsLastTimes: {},
})

export const ConversationProvider = (props: any) => {
  const [currentConversationId, setCurrentConversationId] = useState<EntityId | undefined>()
  const [conversationsMap, setConversationsMap] = useState<ConversationContextType["conversationsMap"]>({})
  const [conversationMessageMap, setConversationMessageMap] = useState<
    ConversationContextType["conversationMessageMap"]
  >({})
  const [messageConversationMap, setMessageConversationMap] = useState<
    ConversationContextType["messageConversationMap"]
  >({})
  const [messageMap, setMessageMap] = useState<Record<string, Message>>({})
  const [messagesQueue, setMessagesQueue] = useState<Record<EntityId, number>>({})
  const [currentIndex, setCurrentIndex] = useState<number>(0)
  const [fileMessagesQueue, setFileMessagesQueue] = useState<ConversationContextType["fileMessagesQueue"]>({})
  const [conversationsDrafts, setConversationsDrafts] = useState<ConversationContextType["conversationsDrafts"]>({})
  const [groupConversationsLastTimes, setGroupConversationsLastTime] = useState<
    ConversationContextType["groupConversationsLastTimes"]
  >({})

  const [friendOnlineStatusMap, setFriendOnlineStatusMap] = useState<ConversationContextType["friendOnlineStatusMap"]>(
    {},
  )
  const [groupMap, setGroupMap] = useState<ConversationContextType["groupMap"]>({})

  const enqueueMessage = useCallback(
    (message: Message) => {
      const { id: queueId, conversationId } = message

      // 发送消息后更新会话的最后一条消息
      setConversationsMap?.((prev) =>
        produce(prev, (draft) => {
          draft[conversationId] = {
            ...draft[conversationId],
            latestMessageTimestamp: message?.timestamp,
            message,
            latestMessageId: message?.id,
          }
        }),
      )

      setMessagesQueue((prev) =>
        produce(prev, (draft) => {
          draft[queueId] = 0
          void getSettingsDatabase()?.setOne({ id: "messagesQueue", value: draft })
        }),
      )
      setMessageMap((prev) =>
        produce(prev, (draft) => {
          if (message.id) {
            draft[message.id] = message
          }
        }),
      )
      setConversationMessageMap?.((prev) =>
        produce(prev, (draft: ConversationContextType["conversationMessageMap"]) => {
          if (conversationId in draft) {
            draft[conversationId][message.id] = message
          } else {
            draft[conversationId] = {
              [message.id]: message,
            }
          }
        }),
      )
      setMessageConversationMap((prev) =>
        produce(prev, (draft) => {
          if (message.id) {
            draft[`${message.id}`] = conversationId
          }
        }),
      )
      void getMessagesDatabase()?.setOne(message)
    },
    [setConversationsMap, setMessagesQueue, setMessageMap, setConversationMessageMap, setMessageConversationMap],
  )

  const requeueMessage = useCallback(
    (id: EntityId) => {
      setMessagesQueue((prev) =>
        produce(prev, (draft) => {
          if (draft[id] === undefined) {
            return
          }

          draft[id] += 1
          void getSettingsDatabase()?.setOne({ id: "messagesQueue", value: draft })
        }),
      )
    },
    [setMessagesQueue],
  )

  const dequeueMessage = useCallback((queueId: EntityId, messageId: EntityId, timestamp: number) => {
    // const update = { id: queueId, changes: { id: messageId, timestamp } }
    // storage.set(MAP_OF_QUEUE_ID_TO_SEVER_ID, { ...storage.get(MAP_OF_QUEUE_ID_TO_SEVER_ID), [queueId]: messageId })
    // void getMessagesDatabase()?.updateOne(update)
    // setMessagesQueue((prev) =>
    //   produce(prev, (draft) => {
    //     delete draft[queueId]
    //     void getSettingsDatabase()?.setOne({ id: "messagesQueue", value: draft })
    //   }),
    // )
    // // const tempMessageConversationMap = cloneDeep(messageConversationMap) || {}
    // const conversationId = messageConversationMap[queueId]
    // setConversationMessageMap((prev) =>
    //   produce(prev, (draft) => {
    //     const newItem = {
    //       ...draft?.[conversationId][queueId],
    //       id: messageId,
    //       timestamp,
    //     }
    //     delete draft[conversationId][queueId]
    //     draft[conversationId][messageId] = newItem
    //     setMessageMap((prev) =>
    //       produce(prev, (draft) => {
    //         delete draft[queueId]
    //         draft[messageId] = newItem
    //       }),
    //     )
    //   }),
    // )
    // setMessageConversationMap((prev) =>
    //   produce(prev, (draft) => {
    //     const conversationId = draft?.[queueId]
    //     delete draft[queueId]
    //     draft[messageId] = conversationId
    //   }),
    // )
    // setConversationsMap((prev) =>
    //   produce(prev, (draft) => {
    //     const targetConversation = draft[conversationId]
    //     if (targetConversation?.message?.id === queueId) {
    //       targetConversation.message.id = messageId
    //       targetConversation.latestMessageId = messageId
    //     }
    //     if (targetConversation?.message) {
    //       void getConversationsDatabase()?.updateOne({
    //         id: conversationId,
    //         changes: { message: targetConversation.message },
    //       })
    //     }
    //   }),
    // )
  }, [])

  const markMessageFailed = useCallback(
    (id: EntityId, reason: number) => {
      setMessagesQueue((prev) => {
        const tempMessagesQueue = cloneDeep(prev)
        tempMessagesQueue[id] = reason
        void getSettingsDatabase()?.setOne({ id: "messagesQueue", value: tempMessagesQueue })

        return tempMessagesQueue
      })
    },
    [setMessagesQueue],
  )

  const enqueueFileMessage = useCallback(
    (message: Message) => {
      const { id: queueId } = message

      setFileMessagesQueue((prev) => {
        const tempFileMessagesQueue = cloneDeep(prev)
        tempFileMessagesQueue[queueId] = false

        return tempFileMessagesQueue
      })
    },
    [setFileMessagesQueue],
  )

  const dispatchFileMessage = useCallback(
    (message: Message) => {
      const { id: queueId } = message

      setFileMessagesQueue((prev) => {
        const tempFileMessagesQueue = cloneDeep(prev)
        tempFileMessagesQueue[queueId] = true

        return tempFileMessagesQueue
      })
    },
    [setFileMessagesQueue],
  )

  const dequeueFileMessage = useCallback(
    (message: Message) => {
      const { id: queueId } = message

      setFileMessagesQueue((prev) => {
        const tempFileMessagesQueue = cloneDeep(prev)
        delete tempFileMessagesQueue[queueId]

        return tempFileMessagesQueue
      })
    },
    [setFileMessagesQueue],
  )
  const dispatchConversationsDrafts = useCallback(
    (draftmessage: Draftmessage) => {
      const { id: queueId, message } = draftmessage
      setConversationsDrafts((prev) => {
        const prevValue = prev[queueId]

        if (prevValue === message) return prev

        const conversationsDraftsQueue = cloneDeep(prev)
        conversationsDraftsQueue[queueId] = message

        return conversationsDraftsQueue
      })
    },
    [setConversationsDrafts],
  )
  const dispatchGroupConversationsLastTime = useCallback(
    (timeMessage: Timemessage) => {
      const { id: queueId, time } = timeMessage
      setGroupConversationsLastTime((prev) => {
        const groupConversationsLastTimeQueue = cloneDeep(prev)
        groupConversationsLastTimeQueue[queueId] = time

        return groupConversationsLastTimeQueue
      })
    },
    [setGroupConversationsLastTime],
  )

  const loadSingleMessage = useCallback(
    async (params: FindSingleMessageParams) => {
      const { rows = [] } = (await bizClient.message.findSingleMessage(params)) || {}
      const filteredRows = rows.filter((msg) => msg.status === 1)
      const tempMessageMap = cloneDeep(messageMap)
      const tempConversationMessageMap = cloneDeep(conversationMessageMap) || {}
      const tempMessageConversationMap = cloneDeep(messageConversationMap) || {}

      const tempRows = filteredRows.map(async (msg) => {
        const conversationId = buildConversationId(
          CONVERSATION_TYPE.FRIEND,
          session.userId === msg.fromUid ? msg.toUid : msg.fromUid,
        )
        const body = await generateMessageBody(msg)

        const message = {
          type: TYPE_MESSAGE_MAPPING[msg.mtype],
          recallStatus: msg.status,
          id: msg.smsgId,
          conversationId,
          fromUserId: msg.fromUid,
          body,
          referenceId: msg.referenceMsgId,
          timestamp: msg.sendTime,
          readStatus: msg.isRead ? { total: 1, read: 1 } : undefined,
          conversationType: msg.ctype === 0 || msg.ctype === 4 ? CONVERSATION_TYPE.FRIEND : CONVERSATION_TYPE.GROUP,
        } as Message

        if (conversationId in tempConversationMessageMap) {
          tempConversationMessageMap[conversationId][message.id] = message
        } else {
          tempConversationMessageMap[conversationId] = {
            [message.id]: message,
          }
        }

        tempMessageMap[msg.smsgId] = message
        tempMessageConversationMap[msg.smsgId] = conversationId

        return message
      })
      setMessageMap(tempMessageMap)
      setConversationMessageMap(tempConversationMessageMap)
      setMessageConversationMap(tempMessageConversationMap)

      return tempRows.length
    },
    [setMessageMap, setConversationMessageMap, setMessageConversationMap],
  )

  const loadGroupMessage = useCallback(
    async (params: FindGroupMessageParams) => {
      const { rows } = await bizClient.message.findGroupMessage(params)
      const tempMessageMap = cloneDeep(messageMap)
      const tempConversationMessageMap = cloneDeep(conversationMessageMap) || {}
      const tempMessageConversationMap = cloneDeep(messageConversationMap) || {}

      const tempRows = rows.map((msg) => {
        const conversationId = buildConversationId(CONVERSATION_TYPE.GROUP, msg.toUid)
        const message: Message = {
          type: TYPE_MESSAGE_MAPPING[msg.mtype],
          recallStatus: msg.status,
          id: msg.smsgId,
          targetId: msg.toUid,
          conversationId,
          fromUserId: msg.fromUid,
          body: generateMessageBody(msg),
          referenceId: msg.referenceMsgId,
          timestamp: msg.sendTime,
          conversationType: msg.ctype === 0 ? CONVERSATION_TYPE.FRIEND : CONVERSATION_TYPE.GROUP,
        }

        if (tempConversationMessageMap[conversationId]) {
          tempConversationMessageMap[conversationId][message.id] = message
        } else {
          tempConversationMessageMap[conversationId] = {
            [message.id]: message,
          }
        }

        tempMessageMap[msg.smsgId] = message
        tempMessageConversationMap[msg.smsgId] = conversationId

        return message
      })

      setMessageMap(tempMessageMap)
      setConversationMessageMap(tempConversationMessageMap)
      setMessageConversationMap(tempMessageConversationMap)

      return tempRows.length
    },
    [setMessageMap, setConversationMessageMap, setMessageConversationMap],
  )

  const clearCurrentUnreadCount = useCallback(
    async (params: Conversation | undefined) => {
      setConversationsMap?.((prev) =>
        produce(prev, (draft) => {
          if (params?.id) {
            draft[params?.id] = {
              ...draft[params?.id],
              unreadCount: 0,
            }
          }
        }),
      )
    },
    [setConversationsMap],
  )
  const deleteMessage = useCallback(
    ({ id, type }: { id: EntityId; type: NullMessageType }) => {
      const message = {
        ...messageMap[id],
        type: "NULL",
        body: { type },
        recallStatus:
          type === "DELETE"
            ? MESSAGE_STATUS.DELETED
            : type === "RECALL"
            ? MESSAGE_STATUS.RECALL
            : MESSAGE_STATUS.NORMAL,
      } as Message

      if (!message) {
        void getMessagesDatabase()?.updateOne({ id, changes: { type: "NULL", body: { type } } })

        return
      }

      const conversationId = message.conversationId

      setMessageMap((prev) =>
        produce(prev, (draft) => {
          draft[message.id] = message
        }),
      )
      setConversationMessageMap((prev) =>
        produce(prev, (draft) => {
          if (!conversationId) return

          if (type === "DELETE") {
            delete draft[conversationId][message.id]
            void getMessagesDatabase()?.removeOne(message.id)
          } else if (type === "RECALL") {
            draft[conversationId][message.id] = message
            void getMessagesDatabase()?.updateOne({ id: message.id, changes: message })
          }

          // 这里更新conversation 最新一条消息的时候需要依赖最新的 conversationMessageMap, 否则在并发情况下会出现消息更新错误的问题
          const tempConversationMessageMap = cloneDeep(draft)
          setConversationsMap((prev) => {
            return produce(prev, (draft) => {
              if (!conversationId) return

              const messages = Object.values(tempConversationMessageMap[conversationId]).sort(messageSortFn)
              const messageLength = messages.length

              if (conversationId in draft) {
                if (type === "DELETE") {
                  if (messageLength > 0) {
                    const message = messages[messageLength - 1]

                    draft[conversationId].message = message
                    draft[conversationId].latestMessageTimestamp = message?.timestamp
                  } else {
                    draft[conversationId].message = undefined
                  }
                } else if (type === "RECALL") {
                  draft[conversationId].message = message
                }

                void getConversationsDatabase()?.upsertOne(draft[conversationId])
              }
            })
          })
        }),
      )
    },
    [messageMap],
  )
  const deleteMessages = useCallback(
    (ids: EntityId[]) => {
      const messageListWithEntity: Message[] = []
      const messageListWithoutEntity: EntityUpdate<Message>[] = []
      const deleteMessageFragment: Partial<Message> = {
        type: "NULL",
        body: { type: "DELETE" },
      }
      const tempMessageMap = cloneDeep(messageMap)
      const conversationId = messageConversationMap?.[ids[0]]

      if (conversationId) {
        const tempConversationMessageMap = cloneDeep(conversationMessageMap[conversationId])
        const tempMessages = Object.values(tempConversationMessageMap).sort(messageSortFn)
        const tempMessageLength = tempMessages.length
        ids.forEach((id) => {
          if (messageMap[id]) {
            messageListWithEntity.push({
              ...(messageMap[id] as Message),
              ...(deleteMessageFragment as Message),
            })
            delete tempMessageMap[id]
          } else {
            messageListWithoutEntity.push({ id, changes: deleteMessageFragment })
          }

          if (conversationId) {
            delete tempConversationMessageMap[id]
          }
        })
        setConversationsMap((prev) => {
          if (!conversationId) return prev

          const tempConversationMap = cloneDeep(prev)
          tempConversationMap[conversationId].message =
            tempMessageLength > 1 ? tempMessages[tempMessageLength - 1] : undefined
          void getConversationsDatabase()?.upsertOne(tempConversationMap[conversationId])

          return tempConversationMap
        })

        setConversationMessageMap((prev) =>
          produce(prev, (draft) => {
            draft[conversationId] = tempConversationMessageMap
          }),
        )

        const messageDb = getMessagesDatabase()
        void messageDb?.updateMany(messageListWithoutEntity)
        // void messageDb?.setAll(messageListWithEntity)
        setMessageMap(tempMessageMap)
      }
    },
    [
      messageMap,
      messageConversationMap,
      conversationMessageMap,
      setConversationsMap,
      setConversationMessageMap,
      setMessageMap,
    ],
  )

  const deleteConversation = useCallback(
    (id: EntityId) => {
      setConversationsMap((prev) =>
        produce(prev, (draft) => {
          delete draft[id]
          void getConversationsDatabase()?.removeOne(id)
        }),
      )
      setConversationMessageMap((prev) =>
        produce(prev, (draft) => {
          delete draft[id]
        }),
      )
    },
    [setConversationsMap, setConversationMessageMap],
  )

  const currentConversation = useMemo(() => {
    return currentConversationId ? conversationsMap[currentConversationId] : undefined
  }, [conversationsMap, currentConversationId])

  const clearConversations = useCallback(() => {
    setConversationsMap({})
    setConversationMessageMap({})
    setMessageMap({})
    setMessageConversationMap({})
    setGroupMap({})
  }, [setConversationsMap, setConversationMessageMap, setMessageMap, setMessageConversationMap, setGroupMap])

  const contextValue = useMemo(
    () => ({
      currentIndex,
      setCurrentIndex,
      markMessageFailed,
      dequeueMessage,
      requeueMessage,
      messageMap,
      setMessageMap,
      messagesQueue,
      enqueueMessage,
      conversationMessageMap,
      setConversationMessageMap,
      currentConversation,
      currentConversationId,
      setCurrentConversationId,
      conversationsMap,
      setConversationsMap,
      messageConversationMap,
      setMessageConversationMap,
      dequeueFileMessage,
      dispatchFileMessage,
      enqueueFileMessage,
      dispatchConversationsDrafts,
      conversationsDrafts,
      dispatchGroupConversationsLastTime,
      groupConversationsLastTimes,
      deleteConversation,
      fileMessagesQueue,
      clearCurrentUnreadCount,

      loadSingleMessage,
      loadGroupMessage,

      friendOnlineStatusMap,
      setFriendOnlineStatusMap,

      deleteMessage,
      deleteMessages,
      clearConversations,

      groupMap,
      setGroupMap,
    }),
    [
      currentIndex,
      setCurrentIndex,
      markMessageFailed,
      dequeueMessage,
      requeueMessage,
      messageMap,
      setMessageMap,
      messagesQueue,
      enqueueMessage,
      conversationMessageMap,
      setConversationMessageMap,
      currentConversation,
      currentConversationId,
      setCurrentConversationId,
      conversationsMap,
      setConversationsMap,
      messageConversationMap,
      setMessageConversationMap,
      dequeueFileMessage,
      dispatchFileMessage,
      enqueueFileMessage,
      dispatchConversationsDrafts,
      conversationsDrafts,
      dispatchGroupConversationsLastTime,
      groupConversationsLastTimes,
      deleteConversation,
      fileMessagesQueue,
      clearCurrentUnreadCount,

      loadSingleMessage,
      loadGroupMessage,

      friendOnlineStatusMap,
      setFriendOnlineStatusMap,

      deleteMessage,
      deleteMessages,
      clearConversations,

      groupMap,
      setGroupMap,
    ],
  )

  // debug: shallow compare top-level keys of context value to see which fields change
  const _prevContextRef = useRef<any>()
  useEffect(() => {
    if (!isZiDebugConversations()) {
      return
    }

    const prev = _prevContextRef.current

    if (!prev) {
      _prevContextRef.current = contextValue

      return
    }

    const changedKeys: string[] = []
    const keys = Object.keys(contextValue) as Array<keyof typeof contextValue>
    for (const key of keys) {
      if (prev[key] !== contextValue[key]) changedKeys.push(String(key))
    }

    if (changedKeys.length > 0) {
      // limit log volume: only print concise list
      console.log(`[ConversationProvider] context changed keys: ${changedKeys.join(", ")}`)
    }

    _prevContextRef.current = contextValue
  }, [contextValue])

  return <ConversationContext.Provider value={contextValue}>{props.children}</ConversationContext.Provider>
}
