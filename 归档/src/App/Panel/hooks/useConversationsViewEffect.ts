import { useEffect } from "react"

import { parseConversationId } from "~/entities"
import { useSetSetting, useSetting } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { getCurrentConversationId } from "~/StateManager"

/**
 * 为会话面板更新视图键的 hook 函数
 */
export const useConversationsViewEffect = () => {
  const contactsViewKey = useSetting("contactsViewKey")
  const setViewKey = useSetSetting("viewKey")

  const currentConversationId = getCurrentConversationId()

  useEffect(() => {
    if (currentConversationId) {
      const [type] = parseConversationId(currentConversationId)

      switch (type) {
        case CONVERSATION_TYPE.FRIEND:
          setViewKey("FRIEND_CHAT")
          break
        case CONVERSATION_TYPE.GROUP:
          setViewKey("GROUP_CHAT")
          break
        default:
          setViewKey("EMPTY_CHAT")
      }
    }

    return
  }, [contactsViewKey, currentConversationId, setViewKey])
}
