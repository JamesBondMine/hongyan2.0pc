import { t } from "i18next"
import { useCallback } from "react"

import { buildConversationId, Message, parseConversationId, User } from "~/entities"
import { useCreateFriendConversation, useCreateGroupConversation, useCurrentConversation } from "~/hooks/conversations"
import { useFlashToast } from "~/hooks/toasts"
import {
  buildSendMessageWithoutBinary,
  CONVERSATION_TYPE,
  CONVERSATION_TYPE as Conversation_type,
  MessageObject,
  SelectUserGroupItem,
} from "~/proto"
import { IMChatMessageList } from "~/proto/im_message"
import { MessageForPreCheck } from "~/services/java/biz-sdk/MessageService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import {
  deleteEnqueueMessage,
  enqueueSendMessage,
  getUserById,
  messagesModule,
  updateConversationDB,
  updateMessage,
  useConversationModel,
} from "~/StateManager"
import { getMessageByIdDB, loadMessage } from "~/StateManager/Init/loadMessage"
import { EntityId, generateId } from "~/utils"
import { NormalMessageObject } from "~/utils/types"

import { useCreateMessage } from "./useCreateMessage"

/**
 * 返回用于发送消息的函数
 *
 * @returns 用于发送消息的函数
 */
export const useSendMessage = () => {
  const createMessage = useCreateMessage()

  return useCallback(
    async (
      conversationType: CONVERSATION_TYPE,
      targetId: EntityId,
      messageObject: MessageObject & { senderName?: string; senderAvatar?: string },
      referenceId?: EntityId,
      blockListOnTime?: boolean,
    ) => {
      let referenceMessageId = undefined

      if (referenceId) {
        const conversationId = buildConversationId(conversationType, targetId)
        const referenceMessage = !!referenceId && (await getMessageByIdDB(referenceId, conversationId))

        if (referenceMessage) {
          referenceMessageId = referenceMessage?.ackMsgId
        }
      }

      const message = createMessage(conversationType, targetId, messageObject, referenceMessageId, blockListOnTime)

      enqueueSendMessage(message)
    },
    [createMessage],
  )
}

/**
 * 返回用于重新发送消息的函数
 *
 * @returns 用于重新发送消息的函数
 */
export const useResendMessage = () => {
  return useCallback((message: Message) => {
    messagesModule.dispatch(
      updateMessage({
        conversationId: message.conversationId,
        id: message.id,
        properties: { type: "DELETE" },
      }),
    )

    messagesModule.dispatch(deleteEnqueueMessage(message.id))

    const queueId: EntityId = `${message.conversationId}-queue-${generateId()}`
    const { senderGroupMemberInfo, ...resMessage } = message
    const newMessage = { ...resMessage, id: queueId }
    enqueueSendMessage(newMessage)
  }, [])
}
// 预检会话消息
export const messageForwardPreCheckInfo = async (messages: User[], messageCount?: number) => {
  const dialogMessage = messages.map((item) => {
    return {
      dialogType: item.type === Conversation_type.GROUP ? 1 : 0,
      dialogId: item.id,
      avatar: item.avatar,
      nickname: item.nickname,
    }
  })
  const dialogMessageParams = { dialogs: dialogMessage, forwardCount: messageCount || 0 } as MessageForPreCheck
  try {
    const res = await bizClient.message.messageForwardPreCheck(dialogMessageParams)

    return res
  } catch (error) {
    return Promise.reject(error)
  }
}

// 用于转发，单条多人， 多选多人
export const useTransmitMessage = () => {
  const currentConversation = useCurrentConversation()
  const flashToast = useFlashToast()
  const conversationModel = useConversationModel("conversations")
  const createFriendConversation = useCreateFriendConversation()
  const createGroupConversation = useCreateGroupConversation()

  return useCallback(
    async (messages: Message[], selectedMembers: SelectUserGroupItem[]) => {
      const currentConversationId = currentConversation?.id || messages[0].conversationId

      if (!messages.length || !selectedMembers.length || !currentConversationId) {
        return
      }

      const [type, targetId] = parseConversationId(currentConversationId)

      const iMChatMessage = formatMessages(messages, targetId, type)
      const source = session.deviceType
      const toMessage = selectedMembers.map((selectMember) => {
        return {
          chatType: selectMember.type === Conversation_type.GROUP ? 1 : 0,
          to: selectMember.targetId || selectMember.id,
          msgId: messages.map((message) => `${message.conversationId}-queue-${generateId()}`),
        }
      })

      const messageParams = {
        iMChatMessage,
        source,
        toMessage,
      }
      try {
        const messageListBinary: Uint8Array = IMChatMessageList.toBinary(messageParams as IMChatMessageList)

        const res = await bizClient.message.messageForwarding(messageListBinary, {
          "Content-Type": "application/octet-stream",
        })

        await new Promise((resolve) => {
          window.setTimeout(() => {
            resolve(true)
          }, 400)
        })

        const promise = selectedMembers.map(async (conversation, index) => {
          const messageIds = res.sMsgId?.[index] || [""]

          if (!messageIds.length || !conversation.type || (!conversation.id && !conversation.targetId)) return

          const targetId = String(conversation.targetId || conversation.id)
          const conversationId = buildConversationId(conversation.type, targetId)

          if (!conversationModel[conversationId]) {
            // 如果 conversation 不存在则创建一条会话
            if (conversation.type === CONVERSATION_TYPE.FRIEND) {
              await createFriendConversation({ conversationId, targetId, isSwitchConversation: false })
            } else if (conversation.type === CONVERSATION_TYPE.GROUP) {
              await createGroupConversation({ conversationId, targetId, isSwitchConversation: false })
            }
          }

          await loadMessage({ conversationId: conversationId, pageNumber: 1, pageSize: messageIds.length + 3 })
          await updateConversationDB(conversationId, {
            latestMessageTimestamp: Date.now() + index,
            latestMessageId: messageIds.pop(),
          })
        })

        await Promise.all(promise)
        flashToast(t("转发成功"))

        return res
      } catch (e: any) {
        const msg: string = (e as Error).message.length > 10 ? e.message.substring(0, 10) + "..." : e.message

        if (e.code === 41002) {
          flashToast(`${t("群组不存在", { msg, defaultValue: "" })}`)
        } else if (e.code === 41003) {
          flashToast(`${t("您已不在某群组", { msg, defaultValue: "" })}`)
        } else if (e.code === 41045) {
          flashToast(`${t("群组已开启全员禁言", { msg, defaultValue: "" })}`)
        } else if (e.code === 41046) {
          flashToast(`${t("您在某群组已被禁言", { msg, defaultValue: "" })}`)
        }
        // flashToast((e as Error).message)

        return Promise.reject(e)
      }
    },
    [currentConversation],
  )
}

// 格式化 messages
export function formatMessages(messages: Message[], targetId: EntityId, type: CONVERSATION_TYPE) {
  return messages.map((messageItem, index) => {
    // 为了识别被转发的消息原始的发送人
    // 如果 messageItem.originFromUserId 不存在，代表消息的原始发送人没有被更改过
    const msgOriginFromUserId = messageItem.originFromUserId || messageItem.fromUserId
    delete messageItem.originFromUserId

    const fromUser = getUserById(messageItem.fromUserId)
    const isAtMessage = messageItem.type === "AT"

    let body: any = messageItem.body

    if (isAtMessage) {
      const { content, atRecord, translate } = messageItem.body
      const res = (translate || content).split(/(\v-?\d+\v)/).map((fragment) => {
        const matchResult = fragment.match(/^\v(-?\d+)\v$/)

        if (!matchResult) return fragment

        const matchUserId = matchResult[1]
        const nickname: string =
          matchUserId === session.userId
            ? t("我自己")
            : (atRecord || {})[matchUserId] ?? t("未知用户", { userId: matchUserId })

        return `@${nickname}`
      })
      body = {
        ...messageItem.body,
        atInfo: [],
        content: res.join(""),
      }
    } else if (messageItem.type === "TEXT") {
      const { content, translate } = messageItem.body
      body = {
        ...messageItem.body,
        translate: "",
        content: !translate || msgOriginFromUserId === session.userId ? content : translate,
      }
    }

    const messageObject = {
      ...(messageItem as NormalMessageObject),
      type: (isAtMessage ? "AT_TO_TEXT" : messageItem.type) as NormalMessageObject["type"],
      body,
    } as NormalMessageObject & { senderAvatar: string; senderName: string }

    return buildSendMessageWithoutBinary({
      queueId: messageItem.id,
      type: Conversation_type[type],
      targetId,
      messageObject,
      referenceId: messageItem.referenceId,
      nick: fromUser?.nickname || fromUser?.username || messageObject.senderName,
      icon: fromUser?.avatar || messageObject.senderAvatar,
      from: messageItem.fromUserId,
      index,
    }).dataBody.chatMessage
  })
}
