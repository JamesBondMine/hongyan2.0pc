import React, { useCallback, useRef, useState } from "react"

import { Card, EntityCard, SimpleMenu } from "~/components"
import { Group } from "~/entities"
import { useQuitGroup, useRawJumpToTheConversation } from "~/hooks"
import { useFetchGroup } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import type { PopupAnchor } from "~/system"
import { getGeometry, getOneGroupChatById } from "~/utils"
/**
 * 群组视图卡片属性
 */
export type GroupsViewCardProps = {
  // 群组 entity
  group: Group
} & Optional<React.ComponentProps<typeof Card>, "avatarNode" | "titleNode">

/**
 * 群组视图卡片
 *
 * @param props 群组视图卡片属性
 * @returns 群组视图卡片节点
 */
export const GroupsViewCard: React.FC<GroupsViewCardProps> = ({ group, ...extraProps }) => {
  // const jumpToTheConversation = useJumpToTheConversation()
  const jumpToTheConversation = useRawJumpToTheConversation()
  const fetchGroup = useFetchGroup()
  const onClick = useCallback(async () => {
    if (!group) return

    // 点击跳转先从本地获取，本地获取很快不受网络影响，若本地无数据，则再从服务端进行阻塞获取
    const groupLocal = await getOneGroupChatById(group.id)

    if (groupLocal) {
      fetchGroup(group.id)
    } else {
      await fetchGroup(group.id)
    }

    jumpToTheConversation({ targetId: group.id, type: CONVERSATION_TYPE.GROUP })
  }, [fetchGroup, group, jumpToTheConversation])

  // 右键菜单退出群组
  const cardRef = useRef<HTMLDivElement>(null)
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const onContextMenu = useCallback(() => {
    const avatarGeometry = getGeometry(cardRef, ".zero-card-avatar .zero-entity-avatar")

    if (avatarGeometry) {
      const { right: anchorX, bottom: anchorY } = avatarGeometry
      requestAnimationFrame(() => setContextMenuAnchor({ anchorX, anchorY }))
    }
  }, [])

  const quitGroup = useQuitGroup(group)
  const onContextMenuClick = useCallback(() => void quitGroup(), [quitGroup])

  return (
    <>
      <EntityCard
        ref={cardRef}
        entity={group}
        gap={12}
        fontWeight={500}
        color="common.foreground"
        sx={{ cursor: "pointer" }}
        centerGridProps={{ justifyContent: "center" }}
        onClick={onClick}
        onContextMenu={onContextMenu}
        {...extraProps}
      />
      <SimpleMenu
        translationKey="退出群聊"
        anchor={contextMenuAnchor}
        setAnchor={setContextMenuAnchor}
        onClick={onContextMenuClick}
      />
    </>
  )
}
