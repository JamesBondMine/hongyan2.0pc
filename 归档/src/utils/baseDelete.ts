import { EntityId } from "@reduxjs/toolkit"

import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { conversationModule, deleteConversation, deleteGroup, groupModule } from "~/StateManager"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"

/**
 * 执行删除本地群组会话和服务端会话
 *
 * @param groupId 群组Id
 * @param conversationId 会话id
 * @param isDeleteServerConversation 是否删除服务端会话
 */
export async function deleteGroupAndRelatedData(
  groupId: EntityId,
  conversationId?: EntityId,
  isDeleteServerConversation?: boolean,
) {
  groupModule.dispatch(deleteGroup(groupId))
  delayLogReport(
    "删除本地群组,执行删除本地群组会话和服务端会话",
    {
      content: `groupId: ${groupId}，是否删除本地会话:${conversationId},是否执行服务端删除:${isDeleteServerConversation}`,
      userId: session.userId,
    },
    LOG_TYPE.CUSTOM,
  )

  if (conversationId) {
    conversationModule.dispatch(deleteConversation(conversationId))
  }

  if (isDeleteServerConversation) {
    await bizClient.dialog.delDialog(1, groupId)
  }
}
