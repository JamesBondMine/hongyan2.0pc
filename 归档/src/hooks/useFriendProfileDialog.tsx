import { EntityId } from "@reduxjs/toolkit"
import { getTargetElement } from "ahooks/lib/utils/domTarget"
import React, { useCallback, useRef } from "react"

import { EntityIdPopup } from "~/entities"
import { useUnsetAllDialogs } from "~/hooks/users"
import { useGeometry, useStopPropagation } from "~/hooks/utils"
import { popupModule, setFriendProfileDialog } from "~/StateManager"

// 同 useInvokeFriendProfileDialog 功能，因其内部有使用useLayoutEffect，造成部分组件不适用，为不影响其他功能，所以复制并修改代码创建此组件
/**
 * 执行调出用户信息弹窗页面
 * @param userId
 */
export const useFriendProfileDialog = (
  userId?: EntityId,
  pointData?: { selector?: string; offsetX?: number; offsetY?: number },
) => {
  const cardRef = useRef<HTMLDivElement>(null)
  const unsetAllDialogs = useUnsetAllDialogs()
  const onClick = useCallback(
    async (e: React.MouseEvent<HTMLDivElement>) => {
      e?.preventDefault()
      e.stopPropagation()
      const targetHtml = e?.target as HTMLDivElement
      pointData = pointData || {}
      const rawEl = getTargetElement(cardRef) || targetHtml

      const selector = pointData.selector
      const avatarGeometry = selector ? rawEl?.querySelector(selector) : rawEl
      const { clientX: anchorX, clientY: anchorY } = e

      unsetAllDialogs()

      if (!avatarGeometry || !userId) {
        return
      }

      // TODO 后期这里的参数可以动态化
      const dialog: EntityIdPopup = {
        id: userId,
        anchorX,
        anchorY,
        offsetX: pointData.offsetX == undefined ? 4 : pointData.offsetX,
        offsetY: pointData.offsetY == undefined ? pointData.offsetY : 4,
      }
      popupModule.dispatch(setFriendProfileDialog(dialog))
    },
    [unsetAllDialogs, userId],
  )

  return {
    cardRef,
    onClick: onClick,
  }
}
