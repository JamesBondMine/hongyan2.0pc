import { EntityId } from "@reduxjs/toolkit"

import { DEFAULT_FRIEND_ID } from "~/constant"
import { buildConversationId, Message, parseConversationId } from "~/entities"
import { CONVERSATION_TYPE, TYPE_MESSAGE_MAPPING } from "~/proto"
import { PaymentNoticeDialogHistory } from "~/services/java/biz-sdk/DialogServie"
import { FindMessage, LoadMessagePragmas } from "~/services/java/biz-sdk/MessageService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { getConversationMessage, messagesModule, setMessageUpdateTime, updateConversationMessage } from "~/StateManager"
import { generateMessageBody } from "~/thunks"
import {
  formatMessageListSearchKeyword,
  formatMessageSearchKeyword,
  generatePaymentNoticeMessage,
  onHandleAboutGroupMessageSwitch,
} from "~/utils"
import { deleteGroupAndRelatedData } from "~/utils/baseDelete"
import { logInfo } from "~/utils/logger"

const convertMessageToMessageData = (message: FindMessage): Message => {
  const isCurrentUser = session.userId === message.fromUid
  const conversationType = [0, 4].includes(message.ctype) ? CONVERSATION_TYPE.FRIEND : CONVERSATION_TYPE.GROUP
  const otherUserId = conversationType === CONVERSATION_TYPE.GROUP || isCurrentUser ? message.toUid : message.fromUid
  const conversationId = buildConversationId(conversationType, otherUserId)
  const body = generateMessageBody(message)

  const messageItem: Message = {
    type: message.status === 1 ? TYPE_MESSAGE_MAPPING[message.mtype] : message.status === 2 ? "RECALL" : "DELETE",
    recallStatus: message.status,
    ackMsgId: message.smsgId,
    id: message.msgId,
    conversationId,
    fromUserId: message.fromUid,
    targetId: otherUserId,
    body,
    referenceId: message.referenceMsgId,
    timestamp: message.sendTime,
    conversationType,
    senderName: message.nick,
    senderAvatar: message.icon,
  }

  if (conversationType === CONVERSATION_TYPE.GROUP) {
    messageItem.readStatus = { total: Number(message.totalNeedReadCount), read: Number(message.haveReadCount) }
  } else {
    messageItem.readStatus = message.isRead ? { total: 1, read: 1 } : undefined

    // 已读逻辑服务端出现问题 所以此字段暂时用本地的
    if (message.fromUid === session.userId) {
      messageItem.inComingRead = true
    } else if (message.isRead) {
      messageItem.inComingRead = true
    }
  }

  return messageItem
}

// 根据分页获取历史消息，在此只做消息的格式化，去重
export async function loadMessage(params: LoadMessagePragmas) {
  if (!params.conversationId) return

  try {
    logInfo(`[进入会话,查询列表消息]`, JSON.stringify(params))

    const result = await bizClient.message.findMessageList(params)
    logInfo(`[进入会话,查询列表消息,结果]`, JSON.stringify(result?.rows.length))

    const rows = result?.rows ?? []
    const ackMessageIds: EntityId[] = []
    const messages: Message[] = []

    rows.forEach((message) => {
      // 单独处理支付通知消息
      if (message.fromUid === DEFAULT_FRIEND_ID.PAYMENT_NOTICE) {
        const paymentNoticeMessage = message as PaymentNoticeDialogHistory
        const messageData = generatePaymentNoticeMessage(paymentNoticeMessage)
        messages.push(messageData)
      } else {
        const messageItem = message as FindMessage
        const msgId = messageItem.msgId

        if (!ackMessageIds.includes(msgId)) {
          ackMessageIds.push(msgId)
          const messageData = convertMessageToMessageData(messageItem)

          if (
            messageData.conversationType === CONVERSATION_TYPE.FRIEND ||
            onHandleAboutGroupMessageSwitch(messageData)
          ) {
            messages.push(messageData)
          }
        } else {
          console.log(`出现msgId:${msgId}重复，在获取历史消息时，将其丢掉`)
        }
      }
    })

    const msg = messages.map((item) => [
      item.id,
      item.ackMsgId,
      item.fromUserId,
      item.type,
      item.type === "TEXT" ? item.body.content : "",
    ])

    logInfo(
      `[进入会话,查询列表消息,结果列表]`,
      JSON.stringify({
        count: msg.length,
        msg,
      }),
    )

    if (messages.length) {
      await saveMessagesDB(messages, true)
      const messageObj = messages.reduce<Record<EntityId, Message>>((previousValue, currentValue) => {
        previousValue[currentValue.id] = currentValue

        return previousValue
      }, {})
      updateConversationMessage(params.conversationId, messageObj)
    }

    return messages
  } catch (error: any) {
    console.error("加载消息时出错:", error)
    logInfo(`[进入会话,查询列表消息,出现异常]`, JSON.stringify(error))

    const [type, targetId] = parseConversationId(params.conversationId)

    if (type === CONVERSATION_TYPE.GROUP && [41003, 41002].includes(error.code)) {
      deleteGroupAndRelatedData(targetId, params.conversationId, true)
    }

    throw error
  }
}

export async function saveMessagesDB(messages: Message[], isListUpdate?: boolean) {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__ || !messages.length) return

  try {
    const formatMessages = formatMessageListSearchKeyword(messages)
    const res = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateMessagesMany(formatMessages)
    // console.log(res)

    if (isListUpdate) {
      const currentTime = new Date().getTime()
      messagesModule.dispatch(setMessageUpdateTime(currentTime))
    }

    // console.log("??????---本地数据保存完成，时间发生变化")
  } catch (error) {
    console.log("本地存储失败", error)

    return undefined
  }
}

// 会跟根据messageId，查询，若存在就更新，若不存在就添加
export async function saveMessageOneDB(message: Message) {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__ || !message) return

  try {
    const formatMessage = formatMessageSearchKeyword(message)
    await window.__ELECTRON_CONTEXT_DB_BRIDGE__.addOneMessage(formatMessage)
  } catch (error) {
    console.log("本地存储失败", message, error)

    return undefined
  }
}

export async function loadMessageDB(params: LoadMessagePragmas): Promise<Message[]> {
  const { conversationId, pageSize = 50, pageNumber = 1 } = params

  try {
    if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
      const result = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getMessagesByConversationId({
        conversationId: String(conversationId),
        pageSize,
        pageNumber,
      })

      if (result && result.length) return result
    }

    return []
  } catch (e) {
    console.error("获取会话列表更新时间异常", e)

    return []
  }
}

// 根据会话id 和 发送人批量删消息
export async function deleteMessageDBByConversationIdAndFromUserId(params: {
  conversationId: string
  fromUserId: string[]
}) {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__ || !params.conversationId || !params.fromUserId) return

  console.log("开始删除本地历史消息", params)

  try {
    const res = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteMessagesByConversationIdAndFromUserId(params)
    console.log("删除本地历史消息结果", res)
  } catch (error) {
    console.log("根据会话id和发送人id删除消息 失败", error)
  }
}

// 删除message
export async function deleteMessageDB(ids: string[]) {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__) return

  try {
    await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteMessagesMany(ids)
  } catch (error) {
    console.log("本地存储失败", error)

    return undefined
  }
}

// 按照会话删除消息
export async function deleteMessagesByConversationIdDB(params: { conversationId: string; timestamp?: number }) {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__ || !params.conversationId) return

  try {
    await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteMessagesByConversationId(params)
  } catch (error) {
    console.log("本地清空失败", error)

    return undefined
  } finally {
    messagesModule.dispatch(setMessageUpdateTime(Date.now()))
  }
}

// 按照会话中的发送者id删除消息
export async function deleteMessagesByFromUserId(conversationId: string, fromUserId: string) {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__ || !conversationId || !fromUserId) return

  try {
    await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteMessagesByFromUserId({ conversationId, fromUserId })
  } catch (error) {
    console.log("本地存储失败", error)

    return undefined
  } finally {
    const currentTime = new Date().getTime()

    messagesModule.dispatch(setMessageUpdateTime(currentTime))
  }
}

export async function getMessageByIdDB(id: EntityId, conversationId?: EntityId): Promise<Message | undefined> {
  if (!id) return undefined

  try {
    let results = !!conversationId && (await getConversationMessage(conversationId, id))

    if (!results) {
      results = await window.__ELECTRON_CONTEXT_DB_BRIDGE__?.getMessageById(String(id))
    }

    return results || undefined
  } catch (e) {
    console.log(e)

    return undefined
  }
}

// 根据会话id获取本地数据最后一条有效消息 ["TEXT","IMAGE","VIDEO","AT","AT_TO_TEXT","FILE","CARD","SRICKERS"]
export async function getLastMessageByConversationIdDB(conversationId: string): Promise<Message | undefined> {
  try {
    const results = await window.__ELECTRON_CONTEXT_DB_BRIDGE__?.getLastMessageByConversationId(conversationId)

    return results || undefined
  } catch (e) {
    console.log(e)

    return undefined
  }
}
