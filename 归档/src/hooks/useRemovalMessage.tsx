import { EntityId } from "@reduxjs/toolkit"

import { session } from "~/session"
import { clearMessageConversation, groupDeleteFromUsersMessage, messagesModule } from "~/StateManager"
import { deleteMessagesByFromUserId } from "~/StateManager/Init/loadMessage"

export const removalMessage = ({
  conversationId,
  memberId,
  msgDel,
}: {
  conversationId: EntityId
  memberId: EntityId
  msgDel: boolean
}) => {
  if (msgDel) {
    groupDeleteFromUsersMessage([memberId], conversationId)
    deleteMessagesByFromUserId(String(conversationId), String(memberId))
  }

  // 若删除的人是自己，将所有本地消息删掉
  if (memberId === session.userId) {
    messagesModule.dispatch(clearMessageConversation({ conversationId }))
  }
}
