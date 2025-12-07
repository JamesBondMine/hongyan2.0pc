import type { EntityId } from "@reduxjs/toolkit"
import { startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useParams } from "react-router"

import { DEFAULT_FRIEND_ID, getSystemDefaultAvatars, isDefaultFriend } from "~/constant"
import {
  buildConversationId,
  Conversation,
  IGroupChatMember,
  IGroupType,
  IUserType,
  Message,
  parseConversationId,
  SendFileType,
  User,
} from "~/entities"
import { useFetchGroup } from "~/hooks/groups"
import { useBlockListFriend } from "~/hooks/users"
import { useSwitchConversation } from "~/hooks/useSwitchConversation"
import { TranslationKey } from "~/i18n"
import { CONVERSATION_TYPE } from "~/proto"
import { ConversationContext } from "~/Provider/ConversationProvider"
import { DialogType } from "~/services/java/biz-sdk/DialogServie"
import { addGroupAssistantDialog } from "~/services/java/dialogs"
import { session } from "~/session"
import {
  addConversation,
  conversationModule,
  getConversationDBById,
  getConversationUnread,
  getDBConversations,
  getUserById,
  loadUser,
  MessageTranslateConfig,
  saveConversation,
  useConversationModel,
  useGroupModel,
  usePopupModel,
  useUserModel,
} from "~/StateManager"
import { getOneFriendById, getOneGroupChatById, getOneGroupChatMemberById, getOneUserById } from "~/utils"
import { makeConversationKey, setConversationLatestMessage } from "~/utils/conversations"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { useFlashToast } from "./toasts"

/**
 * 返回会话
 *
 * @param id 会话 ID
 * @returns 会话或 undefined
 */
export const useConversation = (id?: EntityId) => {
  const { conversationsMap } = useContext(ConversationContext)

  return id ? conversationsMap?.[id] : null
}

/**
 * 返回获取会话方法
 */
export const useGetConversation = () => {
  const { conversationsMap } = useContext(ConversationContext)

  return (id: EntityId) => (id ? conversationsMap?.[id] : null)
}

/**
 * 创建会话
 */
export const useCreateConversation = () => {
  return ({ id, targetId, type, ...rest }: Partial<Conversation>) => {
    return {
      id,
      pinnedTime: 0,
      latestMessageTimestamp: Date.now(),
      targetId,
      type,
      ...rest,
    }
  }
}
export const useRawJumpToTheConversation = () => {
  const createFriendConversation = useCreateFriendConversation()
  const createGroupConversation = useCreateGroupConversation()
  const switchConversation = useSwitchConversation()

  const hasConversation = (id: EntityId): boolean => {
    const st = conversationModule.getState()

    return !!st.conversations[id]
  }

  const inFlightRef = useRef<Map<string, Promise<string>>>(new Map())

  return useCallback(
    async (
      { targetId, type }: { targetId: EntityId; type: CONVERSATION_TYPE },
      groupingType?: "GROUPING",
    ): Promise<void> => {
      const conversationId = buildConversationId(type, targetId)

      if (hasConversation(conversationId)) {
        await switchConversation(conversationId, groupingType)

        return
      }

      const key = String(conversationId)
      let p = inFlightRef.current.get(key)

      if (!p) {
        p = (async () => {
          if (type === CONVERSATION_TYPE.FRIEND) {
            await createFriendConversation({ conversationId, targetId, groupingType })

            return conversationId
          }

          if (type === CONVERSATION_TYPE.GROUP) {
            await createGroupConversation({ conversationId, targetId })

            return conversationId
          }

          const _exhaustive: never = type as never
          throw new Error(`不支持的对话类型: ${_exhaustive}`)
        })()
        inFlightRef.current.set(key, p)
      }

      try {
        const createdId = await p
        await switchConversation(createdId, groupingType)
      } finally {
        inFlightRef.current.delete(key)
      }
    },
    [createFriendConversation, createGroupConversation, switchConversation],
  )
}

// export const useRawJumpToTheConversation = () => {
//   const createFriendConversation = useCreateFriendConversation()
//   const createGroupConversation = useCreateGroupConversation()
//   const switchConversation = useSwitchConversation()
//   const conversationModel = useConversationModel("conversations")

//   return useCallback(
//     async ({ targetId, type }: { targetId: EntityId; type: CONVERSATION_TYPE }, groupingType?: "GROUPING") => {
//       const conversationId = buildConversationId(CONVERSATION_TYPE[type], targetId)
//       const conversation = await getConversationDBById(conversationId)

//       if (!conversation || !conversationModel[conversationId]) {
//         // 如果 conversation 不存在则创建一条会话，并切换到对应的会话
//         type === CONVERSATION_TYPE.FRIEND && createFriendConversation({ conversationId, targetId, groupingType })
//         type === CONVERSATION_TYPE.GROUP && createGroupConversation({ conversationId, targetId })

//         return
//       }

//       // 创建后切换到对应的会话
//       switchConversation(conversation.id, groupingType)
//     },
//     [conversationModel, createFriendConversation, createGroupConversation, switchConversation],
//   )
// }

// 手动创建群发助手
export const useCreateGroupSendingAssistant = () => {
  const targetId = "100001"
  const conversationId = `FRIEND-${targetId}`

  const createConversation = useCreateConversation()
  const { roleConfig } = useCurrentRoleConfigById()

  return async () => {
    if (!roleConfig?.groupHairAssistant?.configValue) {
      return
    }

    try {
      const res = await getConversationDBById(conversationId)

      if (!res) {
        // 调用接口创建群发助手会话
        await addGroupAssistantDialog()

        const conversation = createConversation({
          id: conversationId,
          targetId: targetId,
          type: CONVERSATION_TYPE.FRIEND,
          name: "群发助手",
          avatar: "",
          latestMessageTimestamp: Date.now(),
          dialogType: DialogType.GROUP_SENDING_ASSISTANT,
        }) as Conversation

        // 写入本地数据库
        await saveConversation([conversation])
        // 更新状态树
        conversationModule.dispatch(addConversation(conversation))
      }
    } catch (e) {
      console.error(e)
    }
  }
}

/**
 * 创建一个好友对话。
 * @param {EntityId} conversationId - 对话的唯一标识符。
 * @param {EntityId} targetId - 好友的唯一标识符。
 * @throws {Error} 如果无法找到与给定targetId匹配的好友时，会抛出错误。
 *
 * @returns {Function} 一个接受两个参数（conversationId 和 targetId）的函数，用于创建好友对话。
 */
export const useCreateFriendConversation = () => {
  const createConversation = useCreateConversation()
  const switchConversation = useSwitchConversation()
  const flashToast = useFlashToast()

  return useCallback(
    async ({
      conversationId,
      targetId,
      groupingType,
      isSwitchConversation = true,
    }: {
      conversationId: EntityId
      targetId: EntityId
      groupingType?: "GROUPING"
      isSwitchConversation?: boolean
    }) => {
      // const friend = getFriendById(targetId)
      const friend = await getOneFriendById(targetId)

      if (!friend) return flashToast("暂无好友")

      const conversation = createConversation({
        id: conversationId,
        targetId,
        type: CONVERSATION_TYPE.FRIEND,
        name: friend.remarks || friend.nickname,
        avatar: friend.avatar,
        latestMessageTimestamp: Date.now(),
        dialogType: DialogType.FRIEND,
      }) as Conversation

      // 更新状态树
      conversationModule.dispatch(addConversation(conversation))

      saveConversation([conversation]).then(() => {
        if (isSwitchConversation) {
          switchConversation(conversation.id, groupingType)
        }
      })
    },
    [createConversation, flashToast, switchConversation],
  )
}

export const useCreateGroupConversation = () => {
  const createConversation = useCreateConversation()
  const switchConversation = useSwitchConversation()
  const flashToast = useFlashToast()
  const fetchGroup = useFetchGroup()

  return useCallback(
    async ({
      conversationId,
      targetId,
      isSwitchConversation = true,
      messageId,
    }: {
      conversationId: EntityId
      targetId: EntityId
      isSwitchConversation?: boolean
      messageId?: EntityId
    }) => {
      // const group = getGroupById(targetId)
      let group = await getOneGroupChatById(targetId)

      if (!group) {
        group = await fetchGroup(targetId)

        if (!group) {
          delayLogReport(
            "创建群会话时，在服务器无法取到群信息",
            { content: `groupId: ${targetId}，会话:${conversationId}`, userId: session.userId },
            LOG_TYPE.CUSTOM,
          )
          flashToast("暂无群组")

          return undefined
        }
      }

      const conversation = createConversation({
        ...group,
        id: conversationId,
        targetId,
        type: CONVERSATION_TYPE.GROUP,
        latestMessageTimestamp: Date.now(),
        latestMessageId: messageId,
        unreadCount: messageId ? 1 : 0,
        dialogType: DialogType.GROUP,
      }) as Conversation

      // 更新状态树
      conversationModule.dispatch(addConversation(conversation))

      saveConversation([conversation]).then(() => {
        getConversationUnread()

        if (isSwitchConversation) {
          switchConversation(conversation.id)
        }
      })
    },
    [createConversation, fetchGroup, flashToast, switchConversation],
  )
}

/**
 * 返回当前会话
 *
 * @returns 当前会话或 undefined
 */
export const useCurrentConversation = () => {
  const routeParams = useParams()

  const { type = "", id = "" } = routeParams
  // 从路由获取兼容老代码逻辑，保证获取到currentConversationId
  const currentConversationId = useConversationModel("currentId") || (type ? `${type.toUpperCase()}-${id}` : "")
  const [conversation, setConversation] = useState<Conversation>()

  useEffect(() => {
    if (currentConversationId) {
      getConversation(currentConversationId)
    }
  }, [currentConversationId])

  async function getConversation(id: EntityId) {
    try {
      const results = await getConversationDBById(id)

      if (results) setConversation(results)
    } catch (e) {
      console.log(e)
    }
  }

  return conversation
}

// 根据会话Id查询当前会话信息
export const useConversationByRouteParams = (conversationId?: string) => {
  const routeParams = useParams()
  const switchConversation = useSwitchConversation()
  const { roleConfig: isShowFileAssistant } = useCurrentRoleConfigById("isShowFileAssistant")
  const [conversation, setConversation] = useState<Conversation>()

  const { type = "", id = "" } = routeParams || {}
  const currentConversationId = conversationId || makeConversationKey(type, id)

  useEffect(() => {
    if (!isShowFileAssistant?.configValue && id === DEFAULT_FRIEND_ID.FILE_ASSISTANT) {
      switchConversation(undefined)

      return
    }

    if (currentConversationId) {
      getConversation(currentConversationId)
    }
  }, [currentConversationId, isShowFileAssistant])

  async function getConversation(id: EntityId) {
    try {
      const results = await getConversationDBById(id)

      if (results) setConversation(results)
    } catch (e) {
      console.log(e)
    }
  }

  return conversation
}

/**
 * 特定用户是否在当前用户的黑名单列表
 *
 * @returns 特定用户是否在当前用户的黑名单列表的函数
 */
export const useIsBlockListFriend = () => {
  const blockListFriend = useBlockListFriend()

  // return useCallback((id?: EntityId) => blockListFriend.some((friendId) => friendId === id), [blockListFriend])
  return useCallback((id?: EntityId) => blockListFriend.some((friend) => friend.id === id), [blockListFriend])
}

/**
 * 返回用于设置最后一条消息的函数
 *
 * @returns 用于设置最后一条消息的函数
 */
export const useSetConversationLatestMessage = () => {
  return useCallback((message: Message, isNewMessage = true) => {
    setConversationLatestMessage(message, isNewMessage)
  }, [])
}

export const useCurrentSendFileType = () => usePopupModel("sendFileType") ?? SendFileType.MEDIA

/**
 * 根据消息处理过滤内容
 * @param conversations
 * @returns 处理后的消息
 */
export type EntityByConversation = (IGroupType | IUserType) & Conversation

export const useGetEntityByConversations = () => {
  const [entityConversations, setEntityConversations] = useState<EntityByConversation[]>()

  useEffect(() => {
    getEntityConversations()
  }, [])

  async function getEntityConversations() {
    const entityConversations: any[] = []
    let conversations: Conversation[] = []

    try {
      conversations = await getDBConversations({ size: 50 })
    } catch (e) {
      console.log("获取最近会话错误", e)

      return
    }

    await Promise.all(
      conversations.map(async (conversation) => {
        const currentConversation =
          conversation.type === CONVERSATION_TYPE.FRIEND
            ? await getOneUserById(conversation.targetId)
            : await getOneGroupChatById(conversation.targetId)

        if (currentConversation) {
          entityConversations.push({
            ...currentConversation,
            type: conversation.type,
            avatar: getSystemDefaultAvatars(currentConversation.id) ?? currentConversation?.avatar,
          })
        }

        return currentConversation
      }),
    )

    setEntityConversations(entityConversations)
  }

  return entityConversations
}

// export const useGetEntityByConversation = () => {
//   return async (conversation: Conversation) => {
//     // const currentConversation =
//     //   conversation.type === CONVERSATION_TYPE.FRIEND
//     //     ? (getUserById(conversation.targetId) as User)
//     //     : (getGroupById(conversation.targetId) as Group)
//     const currentConversation =
//       conversation.type === CONVERSATION_TYPE.FRIEND
//         ? await getOneUserById(conversation.targetId)
//         : await getOneGroupChatById(conversation.targetId)

//     if (!currentConversation) return currentConversation

//     return {
//       ...currentConversation,
//       type: conversation.type,
//       avatar: getSystemDefaultAvatars(currentConversation.id) ?? currentConversation.avatar,
//     }
//   }
// }

/**
 * 获取特定会话。
 *
 * @param {EntityId} conversationId - 会话的实体ID。
 *
 * @return {Conversation | undefined} - 返回会话对象，如果找不到对应会话则返回 undefined。
 */

/**
 * 根据会话 ID 获取特定会话的信息。
 *
 * @param {EntityId} conversationId - 要获取信息的会话的 ID。
 *
 * @returns {Conversation | undefined} 返回会话信息对象，如果会话不存在或不允许访问，则返回 undefined。
 */
export const useGetSpecificConversation = (conversation?: Conversation) => {
  const { t } = useTranslation()

  if (!conversation) {
    return undefined
  }

  const { name, targetId } = conversation

  if (conversation && isDefaultFriend(targetId)) {
    return { ...conversation, name: t(name as TranslationKey) }
  }

  return conversation
}

/**
 * 使用该函数来创建与好友的对话。
 * @returns {function} 创建对话的回调函数。
 * @param {Message} message - 包含有关消息的信息。
 */
export const useReceiveCreateConversation = () => {
  const createConversation = useCreateConversation()

  return useCallback(
    async (message: Message) => {
      const { conversationId, targetId, conversationType, id } = message
      let targetUser = getUserById(targetId)

      if (!targetUser) {
        // 如果用户信息不存在，则加载用户信息
        targetUser = await loadUser({ id: targetId, withFriend: true })

        // ？？？ 为啥要停止？不创建了？不创建这不是bug么？ return // 停止继续执行，等待用户信息加载完成
      }

      if (targetUser) {
        const { avatar, nickname, remarks } = targetUser

        const conversation = createConversation({
          id: conversationId,
          targetId: targetId,
          dialogType: conversationType === "FRIEND" ? 0 : 1,
          type: conversationType,
          avatar: avatar,
          name: nickname,
          remarks: remarks,
          latestMessageId: id,
          latestMessageTimestamp: Date.now(),
          unreadCount: message.type === "TEXT" && message.fromUserId !== session.userId && message.body.content ? 1 : 0,
        }) as Conversation

        await saveConversation([conversation])
        getConversationUnread()
      }
    },
    [createConversation],
  )
}

export function useConversationTranslateConfig(conversationId: EntityId): MessageTranslateConfig | undefined {
  const [, targetId] = parseConversationId(conversationId)
  const conversationTranslateConfigMap = useConversationModel("conversationTranslateConfigMap")

  return useMemo(() => {
    return conversationTranslateConfigMap[targetId]
  }, [targetId, conversationTranslateConfigMap])
}

// 监听会话中的引用id
export const useConversationQuotedId = (conversationId: EntityId) => {
  const [quotedId, setQuotedId] = useState<EntityId>()
  const quotedIds = useConversationModel("conversationQuotedId")

  useEffect(() => {
    const quotedId = quotedIds[conversationId]
    setQuotedId(quotedId)
  }, [quotedIds, conversationId])

  return quotedId
}

// 获取当前会话中的某个用户
export const useGetConversationUser = (conversationId?: EntityId, userId?: EntityId) => {
  const [user, setUser] = useState<User | IGroupChatMember>()
  const groupMembers = useGroupModel("groupMembers")
  const groupRobots = useGroupModel("groupRobots")
  const users = useUserModel("users")

  useEffect(() => {
    if (!conversationId || !userId) return setUser(undefined)

    const [conversationType, targetId] = parseConversationId(conversationId)

    // 根据不同会话类型查询用户
    if (conversationType === CONVERSATION_TYPE.GROUP) {
      getMember(targetId, userId)
    } else {
      getUser(userId)
    }
  }, [conversationId, userId, groupMembers, users])

  // 查询用户
  async function getUser(id: EntityId) {
    if (users[id]) {
      return setUser(users[id])
    }

    try {
      const res = await getOneUserById(id)

      if (res) return setUser(res)

      return setUser(undefined)
    } catch (error) {
      return setUser(undefined)
    }
  }

  // 查询群成员
  async function getMember(gid: EntityId, uid: EntityId) {
    if (groupMembers[uid] && groupMembers[uid].groupId === gid) {
      return setUser(groupMembers[uid])
    }

    if (groupRobots[uid]) {
      return setUser({ ...groupRobots[uid], isRobot: true })
    }

    try {
      const groupMemberRes = await getOneGroupChatMemberById(gid, uid)

      if (groupMemberRes) return setUser(groupMemberRes)

      return setUser(undefined)
    } catch (error) {
      return setUser(undefined)
    }
  }

  return user
}
