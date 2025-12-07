import React, { useMemo } from "react"

import { Card, EntityAvatar, EntityCard } from "~/components"
import { parseConversationId, type User } from "~/entities"
import { useCurrentConversation, useMultipleSelectVisible } from "~/hooks"
import { useInvokeFriendProfileDialog } from "~/hooks/useInvokeFriendProfileDialog"
import { CONVERSATION_TYPE } from "~/proto"
import { useGroupModel } from "~/StateManager"

/**
 * 好友视图卡片属性
 */
export type FriendsViewCardProps = {
  // 用户 entity
  user?: User & { isPrivateChat?: boolean }
  showTitle?: boolean
  avatarNodeProps?: Omit<React.ComponentProps<typeof EntityAvatar>, "entity">
} & Optional<React.ComponentProps<typeof Card>, "avatarNode" | "titleNode">

/**
 * 好友视图卡片
 *
 * @param props 好友视图卡片属性
 * @returns 好友视图卡片节点
 */
export const FriendsViewCard: React.FC<FriendsViewCardProps> = ({ user, showTitle = true, ...extraProps }) => {
  const { cardRef, onClick } = useInvokeFriendProfileDialog(user?.id)
  const multipleSelectVisible = useMultipleSelectVisible()
  // 在群会话中，并且不在群成员中，就是机器人
  const currentConversation = useCurrentConversation()
  const groupMembers = useGroupModel("groupMembers")
  const isRobots = useMemo(() => {
    if (!currentConversation || !user) return false

    const [conversationType] = parseConversationId(currentConversation.id)

    if (conversationType !== CONVERSATION_TYPE.GROUP) return false

    if (groupMembers[user.id]) return false

    return true
  }, [user, groupMembers, currentConversation?.id])

  return (
    <EntityCard
      ref={cardRef}
      entity={user}
      gap={12}
      showTitle={showTitle}
      fontWeight={500}
      color="common.foreground"
      centerGridProps={{ justifyContent: "center" }}
      onClick={multipleSelectVisible || user?.isPrivateChat || isRobots ? undefined : onClick}
      sx={{ cursor: "pointer" }}
      {...extraProps}
    />
  )
}
