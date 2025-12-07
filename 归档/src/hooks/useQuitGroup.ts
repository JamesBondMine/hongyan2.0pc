import { useCallback } from "react"

import type { Conversation, Group } from "~/entities"
import { groups } from "~/services"
import { session } from "~/session"
import {
  clearMessageConversation,
  conversationModule,
  deleteConversation,
  deleteGroup,
  groupModule,
  messagesModule,
} from "~/StateManager"
import { deleteGroupAndRelatedData } from "~/utils/baseDelete"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"
import { useSwitchConversation } from "./useSwitchConversation"

/**
 * 返回用于退出群组的函数
 *
 * @param group 将要退出的群组
 * @param conversation 群组会话
 * @returns 用于退出群组的函数
 */
export const useQuitGroup = (group?: Group, conversation?: Conversation) => {
  const switchConversation = useSwitchConversation()
  const flashToast = useFlashToast()

  return useCallback(async () => {
    if (!group) {
      return
    }

    try {
      // 删除数据库 API
      const { clientTime } = await groups.quitGroup(String(group.id))
      // 删除缓存中数据
      groupModule.dispatch(deleteGroup(group.id, clientTime))
      delayLogReport(
        "删除本地群组,用于退出群组的函数",
        { content: `groupId: ${group.id}`, conversationId: session.userId },
        LOG_TYPE.CUSTOM,
      )

      if (conversation) {
        // 这里切换会话
        switchConversation(undefined) //  切换会话 ？
        // 触发删除会话
        conversationModule.dispatch(deleteConversation(conversation.id))
        messagesModule.dispatch(clearMessageConversation({ conversationId: conversation.id }))
      }
      // await fetchGroups()

      return true
    } catch (error: any) {
      if ([41003, 41002].includes(error.code)) {
        // 删除缓存中数据
        deleteGroupAndRelatedData(group.id, conversation?.id)
      }

      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      return false
    }
  }, [group, conversation, switchConversation, flashToast])
}
