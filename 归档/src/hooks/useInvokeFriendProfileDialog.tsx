import { EntityId } from "@reduxjs/toolkit"
import React, { useCallback, useRef } from "react"

import { EntityIdPopup } from "~/entities"
import { useUnsetAllDialogs } from "~/hooks/users"
import { useGeometry, useStopPropagation } from "~/hooks/utils"
import { popupModule, setFriendProfileDialog } from "~/StateManager"

// 同功能 useFriendProfileDialog，因当前hooks有使用useLayoutEffect,造成部分组件不能使用此hooks，所以新创建同类hooks useFriendProfileDialog用来代替
/**
 * 执行调出用户信息弹窗页面
 * @param userId
 */
export const useInvokeFriendProfileDialog = (userId?: EntityId) => {
  const cardRef = useRef<HTMLDivElement>(null)
  const avatarGeometry = useGeometry(cardRef, ".zero-card-avatar .zero-entity-avatar")

  const unsetAllDialogs = useUnsetAllDialogs()
  const onClick = useCallback(
    async (e: React.MouseEvent<HTMLDivElement>) => {
      e?.preventDefault()
      e.stopPropagation()
      const { clientX: anchorX, clientY: anchorY } = e
      unsetAllDialogs()

      if (!avatarGeometry || !userId) {
        return
      }

      // TODO 后期这里的参数可以动态化
      const dialog: EntityIdPopup = { id: userId, anchorX, anchorY, offsetX: 4, offsetY: 4 }
      popupModule.dispatch(setFriendProfileDialog(dialog))
    },
    [unsetAllDialogs, avatarGeometry, userId],
  )

  const onClickWithoutPropagation = useStopPropagation(onClick)

  return {
    cardRef,
    onClick: onClickWithoutPropagation,
  }
}
