import { buildConversationId, Message } from "~/entities"
import { CONVERSATION_TYPE, TYPE_MESSAGE_MAPPING } from "~/proto"
import { FindSingleMessageParams, SingleMessage } from "~/services/java/biz-sdk/MessageService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { getCurrentConversationId, updateRequeueMessage } from "~/StateManager"
import { generateMessageBody, getConversationMessageDatabase, getSettingsDatabase } from "~/thunks"
import { EntityId } from "~/utils"

import { messagesModule, setConversationMessages, setMessages } from "../messages"

/**
 * 将单个消息对象转换为消息数据对象。
 *
 * @param {SingleMessage} message - 单个消息对象。
 *
 * @returns {Message} 消息数据对象。
 */
const convertMessageToMessageData = (message: SingleMessage): Message => {
  const isCurrentUser = session.userId === message.fromUid
  const otherUserId = isCurrentUser ? message.toUid : message.fromUid
  const conversationId = buildConversationId(CONVERSATION_TYPE.FRIEND, otherUserId)
  const body = generateMessageBody(message)

  return {
    type: message.status === 1 ? TYPE_MESSAGE_MAPPING[message.mtype] : message.status === 2 ? "RECALL" : "DELETE",
    recallStatus: message.status,
    ackMsgId: message.msgId,
    id: message.smsgId,
    conversationId,
    fromUserId: message.fromUid,
    targetId: otherUserId,
    body,
    referenceId: message.referenceMsgId,
    timestamp: message.sendTime,
    readStatus: message.isRead ? { total: 1, read: 1 } : undefined,
    inComingRead: message.fromUid !== session.userId ? Boolean(message.isRead) : true,
    conversationType: message.ctype === 0 || message.ctype === 4 ? CONVERSATION_TYPE.FRIEND : CONVERSATION_TYPE.GROUP,
  }
}

/**
 * 更新消息数据对象，仅在需要更新时进行更新。
 *
 * @param {Record<EntityId, Message>} messagesToUpdate - 待更新的消息数据对象。
 * @param {Message} messageData - 新的消息数据对象。
 */
const updateMessages = (messagesToUpdate: Record<EntityId, Message>, messageData: Message) => {
  if (!messagesToUpdate[messageData.id] || messagesToUpdate[messageData.id].timestamp < messageData.timestamp) {
    messagesToUpdate[messageData.id] = messageData
  }
}

/**
 * 加载单聊消息。
 *
 * @param {FindSingleMessageParams} params - 查找单条消息的参数。
 * @param prevTotals 进行递归时记录之前加载的消息数量。
 * @returns {Promise<number>} 加载的消息数量。
 */
export const loadSingleMessage = async (params: FindSingleMessageParams, prevTotals = 0): Promise<number> => {
  try {
    const currentConversationId = getCurrentConversationId()

    const result = await bizClient.message.findSingleMessage(params)
    const rows = result?.rows ?? []

    const totals = !params.sMsgId ? result?.total : undefined

    const dbConversationMessages = currentConversationId
      ? await getConversationMessageDatabase()?.getById(currentConversationId)
      : ({} as any)

    const messagesToInsert: Message[] = []
    const messagesToUpdate: Record<EntityId, Message> = {}

    // 后端要去，返回的数据过滤 msgId，
    const messageListMap = rows.reduce<Record<EntityId, SingleMessage>>((previousValue, currentValue) => {
      const msgId = currentValue.msgId

      if (!previousValue[msgId]) {
        previousValue[msgId] = currentValue
      } else {
        console.log(`出现msgId:${msgId}重复，在获取历史消息时，将其丢掉`)
      }

      return previousValue
    }, {})

    Object.values(messageListMap).forEach((message) => {
      let messageData = convertMessageToMessageData(message)

      // 将每一条的本地数据与 新数据合并，因为有些参数只存在本地 localData
      const localMessage = dbConversationMessages?.[messageData.id]

      if (localMessage) {
        messageData = { ...localMessage, ...messageData }
      }

      messagesToInsert.push(messageData)
      updateMessages(messagesToUpdate, messageData)
    })

    if (currentConversationId) {
      // 批量更新消息到状态管理或数据库
      messagesModule.dispatch(
        setConversationMessages(currentConversationId, { ...dbConversationMessages, ...messagesToUpdate }, totals),
      )
      const messagesQueue = await getSettingsDatabase()?.getById("messagesQueue")

      if (messagesQueue?.value) {
        for (const [queueId, queueValue] of Object.entries(messagesQueue.value)) {
          if (queueValue && queueValue !== -3) {
            messagesModule.dispatch(updateRequeueMessage(queueId, queueValue || 1))
          }
        }
      }
    }

    // 批量更新状态管理中的消息
    messagesModule.dispatch(setMessages(messagesToUpdate))
    const pageNumber = params.pageNumber ? params.pageNumber + 1 : 2

    //  断线重连时，需要重新加载消息，会递归获取，最多获取500条停止,或者10页
    if (
      messagesToInsert.length &&
      params.firstMessageId &&
      !messagesToUpdate[params.firstMessageId] &&
      pageNumber <= 10 &&
      prevTotals < 500
    ) {
      loadSingleMessage({ ...params, pageNumber }, prevTotals + messagesToInsert.length)
    }

    return messagesToInsert.length
  } catch (error) {
    console.error("加载消息时出错:", error)
    throw error
  }
}
