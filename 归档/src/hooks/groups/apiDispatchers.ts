import { EntityId } from "@reduxjs/toolkit"
import { useCallback } from "react"

import { useDeleteConversation } from "~/hooks/useDeleteConversation"
import { CONVERSATION_TYPE } from "~/proto"
import { session } from "~/session"
import { deleteGroup, groupModule, loadGroupList, updateGroup, usePopupModel } from "~/StateManager"
import { openQuickApplication } from "~/StateManager/Popup/processor"
import { fetchGroup } from "~/thunks"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"

import { useCurrentConversation } from "../conversations"
import { useSwitchConversation } from "../useSwitchConversation"

/**
 * 返回用于更新群组 列表的函数
 *
 * @returns 用于更新群组 列表的函数
 */
export const useFetchGroups = () => {
  return useCallback((pageNumber?: number, pageSize?: number) => loadGroupList({ pageNumber, pageSize }), [])
}

/**
 * 返回用于更新群组 的函数
 */
export const useFetchGroup = () => {
  const deleteConversation = useDeleteConversation()

  return useCallback(
    async (groupId?: EntityId) => {
      if (!groupId) return

      const groupData = await fetchGroup(groupId)

      if (!groupData) return

      const { userInGroup, id, status, members } = groupData.details

      if (!userInGroup || (status === "DELETED" && members[session.userId]?.role === "OWNER")) {
        deleteConversation({ type: CONVERSATION_TYPE.GROUP, targetId: groupId })
        groupModule.dispatch(deleteGroup(id, groupData.clientTime))
        delayLogReport(
          "删除本地群组,根据获取回来的群组数据，按条件执行本地删除",
          { content: `userInGroup: ${userInGroup}, status: ${status}`, currentUid: session.userId, members },
          LOG_TYPE.CUSTOM,
        )

        return
      }

      groupModule.dispatch(updateGroup(id, groupData.details))

      return groupData.details
    },
    [deleteConversation],
  )
}

/**
 * 离开群组（主动解散群组|被动被移除群组|主动离开群组）
 */
export const useLeaveGroup = () => {
  const deleteConversation = useDeleteConversation()
  const currentConversation = useCurrentConversation()
  const switchConversation = useSwitchConversation()
  const quickApplicationUrl = usePopupModel("openQuickApplicationUrl")

  const leaveGroup = async (groupId: EntityId) => {
    // 删除群组
    groupModule.dispatch(deleteGroup(groupId))
    // 删除会话
    await deleteConversation({ type: CONVERSATION_TYPE.GROUP, targetId: groupId })

    // 如果为当前会话，清空
    if (currentConversation?.targetId === groupId) {
      switchConversation(undefined)
    }

    // 如果为当前会话内快应用，关闭快应用
    if (quickApplicationUrl?.sourceType === CONVERSATION_TYPE.GROUP && quickApplicationUrl.sourceId === groupId) {
      openQuickApplication()
    }

    delayLogReport(
      "删除本地群组,离开群组（主动解散群组|被动被移除群组|主动离开群组）",
      { content: `groupId: ${groupId}`, currentUid: session.userId },
      LOG_TYPE.CUSTOM,
    )
  }

  return {
    leaveGroup,
  }
}
