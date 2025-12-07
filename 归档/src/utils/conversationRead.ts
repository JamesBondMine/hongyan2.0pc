import { Conversation } from "~/entities"
import { setDialogReadTag } from "~/services/java/dialogs"
import { updateConversationDB } from "~/StateManager"
import { getMessageByIdDB } from "~/StateManager/Init/loadMessage"
import { deleteDBQueueTask, TaskTypeEnum, upsertOneQueueTask } from "~/utils/queueTask"

export type ConversationReadByPagingParamsType = {
  pageSize?: number
  pageNumber?: number
}

export type ConversationReadItemType = {
  id: string
  clearUnReadTime: number
}

// 分页获取数据
export async function getConversationReadByPaging(params: ConversationReadByPagingParamsType) {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__) return

  try {
    return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getConversationReadByPaging(params)
  } catch (error) {
    return undefined
  }
}

// 插入单个，可插入，可更新
export async function upsertOneConversationRead(data: ConversationReadItemType) {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__) return

  try {
    const res = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneConversationRead(data)

    // console.log(res)
    return true
  } catch (error) {
    // console.log(error)
    return false
  }
}

// 递归调用获取数据库数据，避免一次性ipc传输数据大，造成页面卡死
export const getAllConversationRead = async ({
  pageNumber = 1,
  pageSize = 500,
  conversationReadList = [],
}: ConversationReadByPagingParamsType & { conversationReadList?: ConversationReadItemType[] }) => {
  try {
    const result = await getConversationReadByPaging({
      pageNumber,
      pageSize,
    })
    const data = result || []

    if (data.length > 0) {
      conversationReadList = conversationReadList.concat(data)

      if (data.length === pageSize) {
        conversationReadList = await getAllConversationRead({ pageNumber: pageNumber + 1, conversationReadList })
      }
    }
  } catch (error) {
    console.log(error)
  }

  return conversationReadList
}

// 清除会话未读
export const clearConversationUnRead = async (conversation: Conversation) => {
  if (!conversation.unreadCount && !conversation.readTag) return

  // 清除会话未读数
  if (conversation.unreadCount) {
    // 更新本地未读
    updateConversationDB(conversation.id, { readTag: 0, unreadCount: 0 })
    // 记录清除时间
    upsertOneConversationRead({
      id: String(conversation.id),
      clearUnReadTime: conversation.latestMessageTimestamp || 0,
    })

    if (!conversation.latestMessageId) return

    try {
      const message = await getMessageByIdDB(conversation.latestMessageId, conversation.id)

      if (!message || !message.ackMsgId) return

      const readTagParams = {
        dialogType: conversation.dialogType,
        peerUid: String(conversation.targetId),
        readTag: 0,
        latestSMsgId: String(message.ackMsgId),
      }
      // 记录清除未读任务
      const res = await upsertOneQueueTask({ taskType: TaskTypeEnum.ConversationReadTag, taskParams: readTagParams })

      if (!res) return

      // 清除未读数
      await setDialogReadTag(readTagParams)
      // 成功后清除本地记录
      deleteDBQueueTask({ id: res.data.id })
    } catch (error) {
      console.log(error)
    }

    return
  }

  // 修改readTag为0
  if (conversation.readTag) {
    try {
      await setDialogReadTag({
        dialogType: conversation.dialogType,
        peerUid: String(conversation.targetId),
        readTag: 0,
      })
    } catch (error) {
      console.log(error)
    }
  }
}
