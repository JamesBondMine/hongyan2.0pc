import { EntityId } from "@reduxjs/toolkit"
import { type NavigateOptions } from "react-router"

import { conversationModule, setCurrentConversationId } from "~/StateManager"
import { useAppStore } from "~/stores"
import { getRoutePathname, matchConversationId } from "~/utils/common"
import { makeConversationKey } from "~/utils/conversations"
import { logInfo } from "~/utils/logger"

/**
 * 返回切换会话的函数
 *
 * @returns 切换会话的函数
 */
export const useSwitchConversation = () => {
  const { setCurrentConversationId: rawSetCurrentConversationId } = useAppStore()

  return (id: EntityId | undefined, groupingType?: "GROUPING", options?: NavigateOptions) => {
    if (id) {
      logInfo(`[切换会话]`, JSON.stringify({ id, groupingType }))

      const conversationParams = matchConversationId(id as string)

      conversationModule.dispatch(setCurrentConversationId(id))
      const typeKey = makeConversationKey(conversationParams.type, conversationParams.id)

      rawSetCurrentConversationId(typeKey)

      // 若切换的会话为群组，则将群成员，替换成原始群详情中的成员，因为大群群成员肯能会非常多

      if (groupingType == "GROUPING") {
        // 在分组页面的时候跳分组路径
        window.globalNavigate(`/grouping/${conversationParams.type}/${conversationParams.id}`, options)
      } else {
        const isRouteReplace = /^\/conversation\/(friend|group)\/\d+/.test(getRoutePathname())
        const currentNavigateOption = {
          // 会话聊天模式下，路由跳转采用replace的形式，避免小屏返回操作造成顺序错乱
          replace: isRouteReplace,
          ...options,
        }

        window.globalNavigate(
          `/conversation/${conversationParams.type}/${conversationParams.id}`,
          currentNavigateOption,
        )
      }
    } else {
      window.globalNavigate("/conversation", options)
    }
  }
}
