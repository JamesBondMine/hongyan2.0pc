import { EntityId } from "@reduxjs/toolkit"
import React, { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import { ContextMenu, ContextMenuItem, mutedMenuItems } from "~/components"
import { Message } from "~/entities"
import { useMuteGroupMember } from "~/hooks"
import { Grid, PopupAnchor } from "~/system"

type Props = {
  // 消息
  message: Message
  isInGroup?: boolean
  selectedATMember: (id: EntityId) => void
  onRemoveGroup: (targetId: EntityId) => void
  onMutedMemberGroup: (targetId: EntityId) => void
  onDelMsgMemberId: (user: { targetId: string; name: string }) => void
  showRemoveMenu: boolean
} & Omit<React.ComponentProps<typeof ContextMenu>, "children">

export function AvatarContextMenu(props: Props) {
  const {
    message,
    isInGroup,
    setAnchor,
    anchor,
    selectedATMember,
    onRemoveGroup,
    onMutedMemberGroup,
    onDelMsgMemberId,
    showRemoveMenu,
  } = props

  const { senderGroupMemberInfo, targetId, fromUserId } = message
  const { t } = useTranslation()

  const [showMutedMenuAnchor, setShowMutedMenuAnchor] = useState<PopupAnchor>()
  const muteGroupMember = useMuteGroupMember(targetId, fromUserId)

  // 显示的用户名称，如果超过5个字符则截断
  const userNickname = useMemo(() => {
    const nickname = senderGroupMemberInfo?.nickname

    if (nickname && nickname.length > 5) {
      return nickname?.slice(0, 5) + "..."
    }

    return nickname
  }, [senderGroupMemberInfo?.nickname])

  // 计算是否有任何菜单项需要显示
  const hasAnyMenuItem = useMemo(() => {
    // 菜单项 1：@用户名
    const hasAtMember = isInGroup

    // 菜单项 2：禁言/解除禁言
    const hasMutedMenu = showRemoveMenu && isInGroup

    // 菜单项 3：移除群聊
    const hasRemoveGroup = showRemoveMenu && isInGroup

    // 菜单项 4：清空用户消息标题
    const hasDelMsgMember = showRemoveMenu

    return hasAtMember || hasMutedMenu || hasRemoveGroup || hasDelMsgMember
  }, [isInGroup, showRemoveMenu])

  function onShowMutedMenu() {
    if (!anchor) return

    const anchorX = Number(anchor.anchorX) + 112
    const anchorY = Number(anchor.anchorY) + 32

    setShowMutedMenuAnchor({ anchorX, anchorY })
  }

  function onHideMutedMenu() {
    setShowMutedMenuAnchor(undefined)
  }

  // 解除禁言
  async function liftTheMuted(event: any) {
    event.stopPropagation()
    try {
      await muteGroupMember(false)
      setAnchor(undefined)
    } catch (e) {
      console.log(e)
    }
  }

  //  禁言
  async function onMuted(value: number) {
    try {
      if (value === -1) {
        onMutedMemberGroup(fromUserId)

        return
      }

      await muteGroupMember(true, value)
    } catch (e) {
      console.log(e)
    }
  }

  // 移除群聊
  async function handleRemoveGroup(event: any) {
    event.stopPropagation()
    onRemoveGroup(fromUserId)
    setAnchor(undefined)
  }

  // 删除 用户消息
  async function handleDelMsgMemberId(event: any) {
    event.stopPropagation()
    onDelMsgMemberId({
      targetId: String(fromUserId),
      name: senderGroupMemberInfo?.nickname || message.senderName || "",
    })
    setAnchor(undefined)
  }

  // AT 成员
  function onAtMember() {
    selectedATMember(fromUserId)
  }

  return (
    <>
      {hasAnyMenuItem && (
        <ContextMenu setAnchor={setAnchor} anchor={anchor}>
          <Grid container flexDirection="column" p={10} gap={6}>
            {isInGroup && (
              <ContextMenuItem onMouseOver={onHideMutedMenu} onClick={onAtMember}>
                {`@${userNickname}`}
              </ContextMenuItem>
            )}
            {showRemoveMenu &&
              isInGroup &&
              (senderGroupMemberInfo?.muted ? (
                <ContextMenuItem onClick={(e) => liftTheMuted(e)}>{t("解除禁言")}</ContextMenuItem>
              ) : (
                <ContextMenuItem onMouseOver={onShowMutedMenu}>{t("禁言")}</ContextMenuItem>
              ))}
            {showRemoveMenu && isInGroup && (
              <ContextMenuItem onMouseOver={onHideMutedMenu} onClick={(e) => handleRemoveGroup(e)}>
                {t("移除群聊")}
              </ContextMenuItem>
            )}
            {showRemoveMenu && (
              <ContextMenuItem onMouseOver={onHideMutedMenu} onClick={(e) => handleDelMsgMemberId(e)}>
                {t("清空用户消息标题")}
              </ContextMenuItem>
            )}
          </Grid>
        </ContextMenu>
      )}
      {showMutedMenuAnchor && (
        <ContextMenu setAnchor={setAnchor} anchor={showMutedMenuAnchor}>
          <Grid container flexDirection="column" p={10} gap={6}>
            {mutedMenuItems.map((item) => (
              <ContextMenuItem key={`group-member-ban-for-${item.value}`} onClick={() => onMuted(item.value)}>
                {t(item.translateKey)}
              </ContextMenuItem>
            ))}
          </Grid>
        </ContextMenu>
      )}
    </>
  )
}
