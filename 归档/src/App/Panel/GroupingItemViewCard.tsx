import React, { useCallback, useMemo, useTransition } from "react"
import { useNavigate, useParams } from "react-router"

import { Card, EntityCard } from "~/components"
import type { User } from "~/entities"
import { buildConversationId } from "~/entities"
import { useRawJumpToTheConversation, useMultipleSelectVisible } from "~/hooks"
import { useInvokeFriendProfileDialog } from "~/hooks/useInvokeFriendProfileDialog"
import { CONVERSATION_TYPE } from "~/proto"
import { useConversationModel } from "~/StateManager"

/**
 * 分组成员卡片属性
 */
export type GroupingItemViewCardProps = {
  // 用户 entity
  user: User
  showTitle?: boolean
} & Optional<React.ComponentProps<typeof Card>, "avatarNode" | "titleNode">

/**
 * 好友视图卡片
 *
 * @param props 分组成员卡片属性
 * @returns 分组成员卡片节点
 */
const ItemViewCard: React.FC<GroupingItemViewCardProps> = ({ user, showTitle = true, ...extraProps }) => {
  const { cardRef, onClick } = useInvokeFriendProfileDialog(user?.id)
  const multipleSelectVisible = useMultipleSelectVisible()
  const jumpToTheConversation = useRawJumpToTheConversation()

  const params = useParams()
  const [, startTransition] = useTransition()
  // const currentId = useConversationModel("currentId")
  const currentId = useMemo(() => {
    return (params.type + "").toUpperCase() + "-" + params.id
  }, [params.type, params.id])
  const navigate = useNavigate()

  // 切换到聊天视图
  const onChatClick = useCallback(() => {
    if (!user?.id) {
      return
    }

    // TODO 空聊天页面切换到聊天页面性能瓶颈。与ChatView有关
    startTransition(() => {
      // jumpToTheConversation({ targetId: user.id, type: CONVERSATION_TYPE.FRIEND })
      jumpToTheConversation({ targetId: user.id, type: CONVERSATION_TYPE.FRIEND }, "GROUPING")
    })
  }, [jumpToTheConversation, user.id])

  if (!user) return null

  const conversationId = buildConversationId(CONVERSATION_TYPE.FRIEND, user.id)

  return (
    <EntityCard
      height={50}
      ref={cardRef}
      entity={user}
      gap={12}
      showTitle={showTitle}
      fontWeight={500}
      color="common.foreground"
      sx={{
        cursor: "pointer",
        "&:hover": {
          backgroundColor: "card.backgroundHover",
        },
      }}
      centerGridProps={{ justifyContent: "center" }}
      onClick={onChatClick}
      onContextMenu={multipleSelectVisible ? undefined : onClick}
      bgcolor={currentId === conversationId ? "card.backgroundSelected" : undefined}
      {...extraProps}
    />
  )
}
export const GroupingItemViewCard = React.memo(ItemViewCard)
