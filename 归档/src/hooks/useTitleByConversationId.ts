import { useEffect, useState } from "react"

import { CONVERSATION_TYPE } from "~/proto"
import { useConversationModel } from "~/StateManager"
import { getOneUserById, type EntityId, getOneGroupChatById } from "~/utils"

import { useGetUserDisplayName } from "./users"

/**
 * 按会话 ID 返回会话标题
 *
 * @param conversationId 会话 ID
 * @returns 会话标题或 undefined
 */
// export const useTitleByConversationId = (conversationId?: EntityId) => {
//   const getUserDisplayName = useGetUserDisplayName()
//   // const getUser = useGetUser()
//   // const getGroup = useGetGroup()
//   const conversations = useConversationModel("conversations")
//   // const users = useUserModel("users")
//   // if (!conversationId || !conversations[conversationId]) {
//   //   return
//   // }
//   const { targetId, type } = conversations[conversationId]
//   const userInfo = useGetUserById(targetId)
//   const groupInfo = useGroup(targetId)
//   const entity = type === CONVERSATION_TYPE.FRIEND ? userInfo : groupInfo
//   // const entity = type === CONVERSATION_TYPE.FRIEND ? users.get(String(targetId)) : getGroup(targetId)

//   return type === CONVERSATION_TYPE.FRIEND ? getUserDisplayName(entity as User) : (entity as Group)?.name
// }

export const useTitleByConversationId = (conversationId?: EntityId) => {
  const [conversationTitle, setConversationTitle] = useState<string>()
  const getUserDisplayName = useGetUserDisplayName()
  const conversations = useConversationModel("conversations")

  useEffect(() => {
    createConversationTitle()
  }, [conversations])

  async function createConversationTitle() {
    if (!conversationId || !conversations || !conversations[conversationId]) return

    const { targetId, type } = conversations[conversationId]

    try {
      if (type === CONVERSATION_TYPE.FRIEND) {
        const user = await getOneUserById(targetId)
        setConversationTitle(getUserDisplayName(user))
      } else {
        const group = await getOneGroupChatById(targetId)
        setConversationTitle(group?.name)
      }
    } catch (error) {
      console.log(error)
    }
  }

  return conversationTitle
}
