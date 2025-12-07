import { forwardRef } from "react"

import type { Group, IGroup, IGroupChat, User } from "~/entities"
import { useGetUserDisplayName } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { Grid } from "~/system"

import { Card } from "./Card"
import { EntityAvatar } from "./EntityAvatar"

export type UserType = User & { type: CONVERSATION_TYPE }
export type GroupType = Group & { type: CONVERSATION_TYPE }

// export type EntityType = UserType | GroupType

/**
 * Entity 卡片属性，可传入 Card 的属性
 */
export type EntityCardProps = {
  // entity
  entity?: User | IGroupChat
  // 内容
  content?: string
  // 头像节点的属性
  avatarNodeProps?: Omit<React.ComponentProps<typeof EntityAvatar>, "entity">
  // 标题节点的属性
  titleNodeProps?: React.ComponentProps<typeof Grid>
  // 内容节点的属性
  contentNodeProps?: React.ComponentProps<typeof Grid>
  // 是否显示title
  showTitle?: boolean
  // 是否显示在线状态
  whetherDisplayOnlineStatus?: boolean
  // 标题
  title?: string
} & Optional<React.ComponentProps<typeof Card>, "avatarNode" | "titleNode">

/**
 * 用户卡片
 *
 * @param props 用户卡片属性
 *
 * @returns 用户卡片节点
 */
export const EntityCard = forwardRef<HTMLDivElement, EntityCardProps>((props, forwardedRef) => {
  const {
    entity,
    content,
    avatarNodeProps,
    titleNodeProps,
    contentNodeProps,
    whetherDisplayOnlineStatus = true,
    showTitle = true,
    title: titleFromParent,
    ...cardProps
  } = props
  const getUserDisplayName = useGetUserDisplayName()

  // 左侧会话面板title
  const title = titleFromParent || getUserDisplayName(entity as User) || (entity as IGroupChat)?.name

  return (
    <Card
      ref={forwardedRef}
      className="zero-entity-card"
      doNotDisturbed={entity?.doNotDisturbed}
      avatarNode={
        <EntityAvatar
          entity={entity}
          size={36}
          whetherDisplayOnlineStatus={whetherDisplayOnlineStatus}
          {...avatarNodeProps}
        />
      }
      titleNode={
        showTitle ? (
          <Grid
            display="block"
            typography="entityCardTitle"
            color="entityCard.foregroundTitle"
            overflow="hidden"
            whiteSpace="nowrap"
            textOverflow="ellipsis"
            title={title}
            sx={{ fontWeight: 500 }}
            {...titleNodeProps}
          >
            {title}
          </Grid>
        ) : null
      }
      contentNode={
        content ? (
          <Grid
            display="block"
            typography="entityCardContent"
            color="entityCard.foregroundContent"
            overflow="hidden"
            whiteSpace="nowrap"
            textOverflow="ellipsis"
            title={content}
            {...contentNodeProps}
          >
            {content}
          </Grid>
        ) : undefined
      }
      {...cardProps}
    />
  )
})
