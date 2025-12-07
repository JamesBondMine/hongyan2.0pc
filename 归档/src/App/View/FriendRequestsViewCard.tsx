import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button, EntityCard, SimpleMenu } from "~/components"
import type { EntityIdPopup, Invitation, User } from "~/entities"
import {
  useAcceptInvitation,
  useDeleteInvitation,
  useInvitationPeer,
  useInvitationStatus,
  useStopPropagation,
  useUnsetAllDialogs,
} from "~/hooks"
import { popupModule, setFriendProfileDialog, setSendInvitationDialog } from "~/StateManager"
import { Box, Grid, PopupAnchor } from "~/system"
import { EntityId } from "~/utils"

/**
 * 好友邀请视图卡片属性
 */
export type FriendRequestsViewCardProps = {
  // 好友邀请 entity
  invitation: Invitation
  // 当Anchor变化时
  onAnchorChange?: (anchor?: PopupAnchor) => void
  // 是否好友判断
  isFriend: (userId: EntityId) => boolean
}

/**
 * 好友邀请视图卡片
 *
 * @param props 好友邀请视图卡片属性
 * @returns 好友邀请视图卡片节点
 */
export const FriendRequestsViewCard: React.FC<FriendRequestsViewCardProps> = ({
  invitation,
  onAnchorChange,
  isFriend,
}) => {
  // useEffect(() => {
  //   userModule.dispatch({
  //     type: "ADD_READ_KEY",
  //     payload: invitation.hashKey,
  //   })
  // }, [])
  const { t } = useTranslation()
  const cardRef = useRef<HTMLDivElement>(null)
  const menuContentRef = useRef<HTMLDivElement>(null)
  const dateNow = new Date()
  const peerUser = useInvitationPeer(invitation)
  const status = useInvitationStatus(invitation, dateNow)
  const acceptInvitation = useAcceptInvitation(peerUser as User)
  const acceptInvitationWithoutPropagation = useStopPropagation(() => {
    acceptInvitation(invitation.hashKey)
  })

  const currentUserIsFriend = useMemo(() => {
    return isFriend(peerUser.id)
  }, [peerUser])

  const clickable = status !== "SENT" && !(status === "ACCEPTED" && !currentUserIsFriend)
  const unsetAllDialogs = useUnsetAllDialogs()
  // const setAcceptInvitationDialog = useSetAcceptInvitationDialog()

  const onClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const { clientX: anchorX, clientY: anchorY } = e

      unsetAllDialogs()

      if (!clickable || !peerUser) {
        return
      }

      const dialog: EntityIdPopup = { id: peerUser.id, anchorX, anchorY }

      if (status === "ACCEPTED" || currentUserIsFriend) {
        popupModule.dispatch(setFriendProfileDialog({ ...dialog, hideBlock: true, hideDelete: true }))

        return
      }

      if (status === "EXPIRED") {
        popupModule.dispatch(setSendInvitationDialog(dialog))
      }

      // status === "PENDING" && void setAcceptInvitationDialog(dialog)
    },
    [unsetAllDialogs, clickable, peerUser, currentUserIsFriend, status],
  )
  const onClickWithoutPropagation = useStopPropagation(onClick)

  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const onContextMenu = useCallback((e: React.MouseEvent) => {
    const { pageX: anchorX, pageY: anchorY } = e
    requestAnimationFrame(() => setContextMenuAnchor({ anchorX, anchorY }))
  }, [])

  const deleteInvitation = useDeleteInvitation(invitation)
  const onDeleteClick = useCallback(() => {
    deleteInvitation()
  }, [deleteInvitation])

  useEffect(() => {
    onAnchorChange?.(contextMenuAnchor)
  }, [contextMenuAnchor, onAnchorChange])

  // useClickAway 不生效，click被 stopPropagetion 暂时直接用原生事件代替
  useEffect(() => {
    const onClickAway = (e: MouseEvent) => {
      if (!menuContentRef.current) {
        return
      }

      const path = e.composedPath()

      if (!path.includes(menuContentRef.current)) {
        setContextMenuAnchor(undefined)
      }
    }

    document.addEventListener("click", onClickAway, true)

    return () => {
      document.removeEventListener("click", onClickAway)
    }
  }, [])

  if (!peerUser) {
    return null
  }

  return (
    <>
      <EntityCard
        ref={cardRef}
        gap={12}
        entity={peerUser as User}
        color="common.foreground"
        sx={{ cursor: clickable ? "pointer" : undefined }}
        cardAddonNode={
          status === "PENDING" ? (
            <Button color="PRIMARY" onClick={acceptInvitationWithoutPropagation}>
              {t("通过验证")}
            </Button>
          ) : (
            <Grid color="text.foreground" width={72} fontSize={14} lineHeight="16px" textAlign="center">
              {status === "ACCEPTED" ? t("已添加") : status === "EXPIRED" ? t("已过期") : t("等待验证")}
            </Grid>
          )
        }
        titleNodeProps={{ fontWeight: 500 }}
        centerGridProps={{ justifyContent: "center" }}
        onClick={onClickWithoutPropagation}
        onContextMenu={onContextMenu}
      />
      <Box ref={menuContentRef}>
        <SimpleMenu
          translationKey="删除"
          anchor={contextMenuAnchor}
          setAnchor={setContextMenuAnchor}
          onClick={onDeleteClick}
        />
      </Box>
    </>
  )
}

export const MemoedFriendRequestsViewCard = React.memo(FriendRequestsViewCard)
