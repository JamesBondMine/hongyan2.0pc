import { Message } from "~/entities"
import { session } from "~/session"
import { getGroupById, messagesModule, updateMessage } from "~/StateManager"
import { EntityId, getOneGroupChatMemberById } from "~/utils"
import { setConversationLatestMessage } from "~/utils/conversations"

type LimitsProps = {
  conversationId: EntityId
  notificationMessage: Message
  operatorId: EntityId
  memberId: EntityId
  groupInformStatus: number
}

export const useLimits = () => {
  // const setConversationLatestMessage = useSetConversationLatestMessage()

  return async ({ conversationId, notificationMessage, operatorId, memberId, groupInformStatus }: LimitsProps) => {
    // 后台群通知权限关闭时，不显示
    if (groupInformStatus !== 1) return

    const groupInfo = getGroupById(notificationMessage.targetId)
    const currentOperator = await getOneGroupChatMemberById(groupInfo?.id, operatorId)

    if (session.userId === memberId) {
      messagesModule.dispatch(
        updateMessage({ conversationId, id: notificationMessage.id, properties: notificationMessage }),
      )

      setConversationLatestMessage(notificationMessage, false)

      return
    }

    if (
      session.userId === operatorId &&
      (groupInfo?.currentUserRole === "ADMIN" || groupInfo?.currentUserRole === "OWNER")
    ) {
      messagesModule.dispatch(
        updateMessage({ conversationId, id: notificationMessage.id, properties: notificationMessage }),
      )

      setConversationLatestMessage(notificationMessage, false)

      return
    }

    if (groupInfo?.currentUserRole === "OWNER" && session.userId !== operatorId && currentOperator?.role === "ADMIN") {
      messagesModule.dispatch(
        updateMessage({ conversationId, id: notificationMessage.id, properties: notificationMessage }),
      )

      setConversationLatestMessage(notificationMessage, false)

      return
    }
  }
}
