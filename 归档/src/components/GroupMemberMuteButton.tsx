import { EntityId } from "@reduxjs/toolkit"
import { useToggle } from "ahooks"
import React, { useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { ContextMenu, ContextMenuItem, ContextMenuItemProps, GroupManagementOperationButton } from "~/components"
import { ReactComponent as IconMuteGroupMember } from "~/components/assets/icon-group-mute-member.svg"
import { ReactComponent as IconMutedGroupMember } from "~/components/assets/icon-group-muted-member.svg"
import { DetailedGroupMember, useMuteGroupMember, useStopPropagation, useUnsetFriendProfileDialog } from "~/hooks"
import type { TranslationKey } from "~/i18n"
import { Grid, PopupAnchor } from "~/system"

import GroupMutedModal from "./GroupMutedModal"
import { Tooltip } from "./Tooltip"

/**
 * 群组成员属性
 */
export type GroupMemberMuteMenuProps = {
  index?: number
  /**
   * 群组成员实体
   */
  entity: DetailedGroupMember
  /**
   * 群组ID
   */
  groupId: EntityId
}

/**
 * 把菜单项集中定义，方便维护
 */
export const mutedMenuItems: { translateKey: TranslationKey; value: number; props?: ContextMenuItemProps }[] = [
  // { translateKey: "禁言1分钟", value: 1 },
  { translateKey: "禁言10分钟", value: 10 },
  { translateKey: "禁言1小时", value: 60 },
  { translateKey: "禁言12小时", value: 720 },
  { translateKey: "禁言24小时", value: 1440 },
  { translateKey: "禁言7天", value: 10080 },
  { translateKey: "禁言30天", value: 43200 },
  { translateKey: "永久禁言", value: -1 },
]

/**
 * 群组用户禁言按钮
 *
 * @param entity 群组成员信息
 * @param groupId 群组ID
 * @param index
 * @returns 群组用户禁言按钮节点
 */
export const GroupMemberMuteButton: React.FC<GroupMemberMuteMenuProps> = ({ entity, groupId, index }) => {
  const { t } = useTranslation()
  const [anchor, setAnchor] = useState<PopupAnchor>()
  const [isShowMutedModal, { setLeft: closeMutedModal, setRight: openMutedModal }] = useToggle(false)
  const menuContentRef = useRef<HTMLDivElement>(null)
  const muteGroupMember = useMuteGroupMember(groupId, entity.id)
  const unsetFriendProfileDialog = useUnsetFriendProfileDialog()
  const createMenuCallback = useCallback(
    (value: number) => {
      return (e: React.MouseEvent<HTMLDivElement>) => {
        e.stopPropagation()

        if (value === -1) {
          openMutedModal()

          return
        }

        void muteGroupMember(true, value)
        setAnchor(undefined)
      }
    },
    [muteGroupMember],
  )

  // 解除禁言
  const onUnBanMemberClick = useCallback(
    async (event: React.MouseEvent) => {
      unsetFriendProfileDialog()

      if (entity.muted) {
        await muteGroupMember(false, 0)

        return
      }

      if (anchor) {
        setAnchor(undefined)
      }

      setAnchor({
        anchorY: 20,
        anchorX: -110,
        placementY: window.innerHeight / 2 < (event.pageY || 0) ? "TOP" : "BOTTOM",
      })
    },
    [anchor, entity.muted, muteGroupMember, unsetFriendProfileDialog],
  )

  const onUnBanMemberClickWithStopPropagation = useStopPropagation(onUnBanMemberClick)

  // useClickAway 不生效，暂时直接用原生事件代替
  useEffect(() => {
    const onClickAway = (e: MouseEvent) => {
      if (!menuContentRef.current) {
        return
      }

      const path = e.composedPath()

      if (!path.includes(menuContentRef.current)) {
        setAnchor(undefined)
      }
    }
    document.addEventListener("click", onClickAway, true)

    return () => {
      document.removeEventListener("click", onClickAway)
    }
  }, [])

  return (
    <Grid sx={{ position: "relative" }}>
      <Tooltip title={t("个人禁言")} placement="LEFT" isPlacementBottom={index === 0}>
        <GroupManagementOperationButton
          onClick={onUnBanMemberClickWithStopPropagation}
          iconNode={entity.muted ? <IconMutedGroupMember /> : <IconMuteGroupMember />}
        />
      </Tooltip>
      <ContextMenu
        anchor={anchor}
        setAnchor={setAnchor}
        sx={{ position: "absolute" }}
        style={{ left: undefined, right: 0 }}
      >
        <Grid py={10} ref={menuContentRef}>
          {mutedMenuItems.map((item) => (
            <ContextMenuItem
              mx={10}
              key={`group-member-ban-for-${item.value}`}
              onClick={createMenuCallback(item.value)}
            >
              {t(item.translateKey)}
            </ContextMenuItem>
          ))}
        </Grid>
      </ContextMenu>
      {isShowMutedModal && <GroupMutedModal onCancel={closeMutedModal} groupId={groupId} fromUserId={entity.id} />}
    </Grid>
  )
}
