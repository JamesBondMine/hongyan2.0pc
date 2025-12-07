import { buildConversationId, Message } from "~/entities"
import { CONVERSATION_TYPE, TYPE_MESSAGE_MAPPING } from "~/proto"
import { FindGroupMessageParams, GroupMessage } from "~/services/java/biz-sdk/MessageService"
import { bizClient } from "~/services/java/clients"
import { getCurrentConversationId } from "~/StateManager"
import { generateMessageBody, getConversationMessageDatabase } from "~/thunks"
import { EntityId } from "~/utils"
import { deleteGroupAndRelatedData } from "~/utils/baseDelete"

import { messagesModule, setConversationMessages, setMessages } from "../messages"

/**
 * 加载群聊消息。
 *
 * @param {FindGroupMessageParams} params - 查找单条消息的参数。
 *
 * @param prevTotals 进行递归时记录之前加载的消息数量。
 * @returns {Promise<number>} 加载的消息数量。
 */
export const loadGroupMessage = async (params: FindGroupMessageParams, prevTotals = 0): Promise<number> => {
  const currentConversationId = getCurrentConversationId()

  try {
    const result = await bizClient.message.findGroupMessage(params)
    const rows = result?.rows.sort((a, b) => a.sendTime - b.sendTime) || []
    const totals = !params.sMsgId ? result?.total : undefined
    // TODO 这里获取会特别卡暂时为找到问题
    console.time("收到获取db的消息")

    const dbConversationMessages = currentConversationId
      ? await getConversationMessageDatabase()?.getById(currentConversationId)
      : ({} as any)
    console.timeEnd("收到获取db的消息")

    const messagesToInsert: Message[] = []
    const messagesToUpdate: Record<EntityId, Message> = {}

    // 后端要去，返回的数据过滤 msgId，
    rows.reduce<Record<EntityId, GroupMessage>>((previousValue, message) => {
      const msgId = message.msgId

      if (!previousValue[msgId]) {
        const conversationId = buildConversationId(CONVERSATION_TYPE.GROUP, message.toUid)
        const body = generateMessageBody(message)

        let messageData = {
          type: message.status === 1 ? TYPE_MESSAGE_MAPPING[message.mtype] : message.status === 2 ? "RECALL" : "DELETE",
          recallStatus: message.status,
          id: message.smsgId,
          ackMsgId: message.msgId,
          conversationId,
          fromUserId: message.fromUid,
          targetId: message.toUid,
          body,
          referenceId: message.referenceMsgId,
          timestamp: message.sendTime,
          readStatus: { total: message.totalNeedReadCount, read: message.haveReadCount },
          conversationType:
            message.ctype === 0 || message.ctype === 4 ? CONVERSATION_TYPE.FRIEND : CONVERSATION_TYPE.GROUP,
          senderName: message.nick,
          senderAvatar: message.icon,
        }

        // 将每一条的本地数据与 新数据合并，因为有些参数只存在本地 localData
        const localMessage = dbConversationMessages?.[messageData.id]

        if (localMessage) {
          messageData = { ...localMessage, ...messageData }
        }

        if (messageData.type === "RECALL") {
          return previousValue
        }

        // 合并消息更新，只有在消息确实有更新时才进行更新操作
        if (!messagesToUpdate[message.smsgId] || messagesToUpdate[message.smsgId].timestamp < messageData.timestamp) {
          messagesToUpdate[message.smsgId] = messageData
        }

        messagesToInsert.push(messageData)

        previousValue[msgId] = message
      } else {
        console.log(`出现msgId:${msgId}重复，在获取历史消息时，将其丢掉`)
      }

      return previousValue
    }, {})

    if (currentConversationId) {
      messagesModule.dispatch(
        setConversationMessages(currentConversationId, { ...dbConversationMessages, ...messagesToUpdate }, totals),
      )
    }

    messagesModule.dispatch(setMessages(messagesToUpdate))

    //  断线重连时，需要重新加载消息，会递归获取，最多获取500条停止
    if (
      messagesToInsert.length &&
      params.firstMessageId &&
      !messagesToUpdate[params.firstMessageId] &&
      prevTotals < 500
    ) {
      const pageNumber = params.pageNumber ? params.pageNumber + 1 : 2
      loadGroupMessage({ ...params, pageNumber }, prevTotals + messagesToInsert.length)
    }

    return messagesToInsert.length
  } catch (error: any) {
    console.error("加载消息时出错:", error)

    if ([41003, 41002].includes(error.code)) {
      deleteGroupAndRelatedData(params.groupId, currentConversationId, true)
    }

    // 添加适当的错误处理
    throw error
  }
}
