import { useCallback } from "react"

import type { Group } from "~/entities"
import { groups } from "~/services"
import { session } from "~/session"
import { deleteGroup, groupModule } from "~/StateManager"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"
import { useSwitchConversation } from "./useSwitchConversation"

/**
 * 返回用于解散群组的函数
 *
 * @param group 将要解散的群组
 * @returns 用于解散群组的函数
 */
export const useDisbandGroup = (group: Group | undefined) => {
  const switchConversation = useSwitchConversation()
  const flashToast = useFlashToast()

  return useCallback(async () => {
    if (!group) {
      return
    }

    try {
      const { clientTime } = await groups.disbandGroup(group.id)
      groupModule.dispatch(deleteGroup(group.id, clientTime))
      delayLogReport(
        "删除本地群组,用于解散群组的函数",
        { content: `groupId: ${group.id}`, conversationId: session.userId },
        LOG_TYPE.CUSTOM,
      )

      await switchConversation(undefined)

      return true
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      return false
    }
  }, [group, switchConversation, flashToast])
}
