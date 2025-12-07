import { useCallback, useContext } from "react"
import Storage from "store"

import { buildConversationId } from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import { ConversationContext } from "~/Provider"
import { getOneGroupChatById } from "~/utils/groupChats"

// 判断消息，根据发送时间间隔是否可以发送
export const useMessageSendInterval = () => {
  const { groupConversationsLastTimes } = useContext(ConversationContext)

  return useCallback(async ({ targetId, type }: { targetId: string; type: string }) => {
    if (type !== CONVERSATION_TYPE.GROUP) return true

    const groupInfo = await getOneGroupChatById(targetId)
    const currentRole = groupInfo?.currentUserRole
    const conversationId = buildConversationId(CONVERSATION_TYPE.GROUP, targetId)

    const preTime = groupConversationsLastTimes[conversationId]
    const previewTime = Number(preTime || 0) + Number(Storage.get("groupMessageInterval") || "0")
    const currentTime = new Date().getTime() + Number(localStorage.getItem("DifferenceTime") || "0")

    if (currentRole === "OWNER" || currentRole === "ADMIN") {
      return true
    }

    if (!preTime || previewTime <= currentTime) {
      return true
    }

    return false
  }, [])
}
