import { CONVERSATION_TYPE } from "~/proto"
import { ReadTagListItemType } from "~/services/java/biz-sdk/DialogServie"
import { session } from "~/session"
import type { DeleteConversationParams } from "~/utils/types"

import { bizClient } from "./clients"

/**
 * 获取会话列表
 * @param pageNumber  起始页(从1开始)
 * @param pageSize    每页数据大小
 * @param pageStart   起始索引(从0开始)
 * @param lastSyncTime 增量更新
 * @returns 会话列表
 */
export const fetchConversations = async (
  pageNumber: number,
  pageSize: number,
  pageStart: number,
  lastSyncTime?: number,
) => {
  return bizClient.dialog.getDialogsPaged(pageNumber, pageSize, pageStart, session.userId, lastSyncTime)
}

/**
 * 删除会话
 * @param params
 *    {
 *     type: 会话类型
 *     targetId: 目标 ID（好友用户 ID 或群组 ID）
 *    }
 */
export const deleteConversation = async (params: DeleteConversationParams): Promise<boolean> => {
  const { type, targetId } = params

  return bizClient.dialog.delDialog(type === CONVERSATION_TYPE.FRIEND ? 0 : 1, targetId)
}

// 添加群发助手
export const addGroupAssistantDialog = async (): Promise<boolean> => {
  return bizClient.dialog.addGroupAssistantDialog()
}

// 修改会话标为未读状态
export const setDialogReadTag = async (params: {
  dialogType: number
  peerUid: string
  readTag: number
  latestSMsgId?: string
}): Promise<boolean> => {
  return bizClient.dialog.setDialogReadTag(params)
}

// 批量更新会话未读状态
export const batchSetDialogReadTag = async (taskList: ReadTagListItemType[]): Promise<boolean> => {
  try {
    return await bizClient.dialog.batchSetReadTag(taskList)
  } catch (e) {
    console.warn("批量更新会话未读状态,异常", e)

    return false
  }
}
