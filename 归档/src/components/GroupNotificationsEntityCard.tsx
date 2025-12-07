import { RefObject, forwardRef, useCallback } from "react"

import type { IGroupChat, User } from "~/entities"
import { useGetUserDisplayName } from "~/hooks"
import { useFriendProfileDialog } from "~/hooks/useFriendProfileDialog"
import { useInvokeFriendProfileDialog } from "~/hooks/useInvokeFriendProfileDialog"
import { Grid } from "~/system"

import { EntityAvatar } from "./EntityAvatar"
import { GroupNotificationsCard } from "./GroupNotificationsCard"

/**
 * Entity 卡片属性，可传入 GroupNotificationsCard 的属性
 */
export type GroupNotificationsEntityCardProps = {
  // entity
  entity: User | IGroupChat
  //
  toEntity: User | IGroupChat
  groupInformation: IGroupChat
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
  // 附言内容
  beDesc?: React.ReactNode
} & Optional<
  React.ComponentProps<typeof GroupNotificationsCard>,
  "avatarNode" | "titleNode" | "toTitleNode" | "toAvatarNode" | "GroupUserNameTitleNode" | "GroupavatarNode"
>

/**
 * 群通知卡片
 *
 * @param props 群通知卡片属性
 * @returns 群通知卡片节点
 */
export const GroupNotificationsEntityCard = forwardRef<HTMLDivElement, GroupNotificationsEntityCardProps>(
  (props, forwardedRef) => {
    const {
      entity,
      toEntity,
      groupInformation,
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
    const { cardRef: entityCardRef, onClick: onEntityClick } = useFriendProfileDialog(entity?.id)
    const { cardRef: toEntityCardRef, onClick: onToEntityClick } = useFriendProfileDialog(toEntity?.id)
    // 左侧会话面板title
    const title = titleFromParent || getUserDisplayName(entity as User) || (entity as IGroupChat)?.name
    const toTitle = titleFromParent || getUserDisplayName(toEntity as User) || (toEntity as IGroupChat)?.name

    const groupInformationName = groupInformation.name

    const renderEntityAvatar = useCallback(
      (entity: User | IGroupChat, cardRef?: RefObject<HTMLDivElement>, onClick?: (e: any, ...rest: any[]) => void) =>
        entity && (
          <EntityAvatar
            // ref={cardRef} 暂不加名片弹窗
            // onClick={onClick}
            entity={entity}
            size={36}
            whetherDisplayOnlineStatus={whetherDisplayOnlineStatus}
            {...avatarNodeProps}
          />
        ),
      [whetherDisplayOnlineStatus, avatarNodeProps],
    )
    const renderTitleNode = useCallback(
      (title: string, cardRef?: RefObject<HTMLDivElement> | null, onClick?: (e: any, ...rest: any[]) => void) =>
        showTitle &&
        title && (
          <Grid
            // ref={cardRef}  暂不加名片弹窗
            // onClick={onClick}
            display="block"
            typography="entityCardTitle"
            color="primary.main"
            overflow="hidden"
            whiteSpace="nowrap"
            textOverflow="ellipsis"
            title={title}
            {...titleNodeProps}
          >
            {title}
          </Grid>
        ),
      [titleNodeProps, showTitle],
    )

    return (
      <GroupNotificationsCard
        ref={forwardedRef}
        className="zero-entity-card"
        doNotDisturbed={entity?.doNotDisturbed}
        avatarNode={renderEntityAvatar(entity, entityCardRef, onEntityClick)}
        toAvatarNode={renderEntityAvatar(toEntity)}
        GroupavatarNode={renderEntityAvatar(groupInformation)}
        titleNode={renderTitleNode(title, null, onEntityClick)}
        toTitleNode={renderTitleNode(toTitle, toEntityCardRef, onToEntityClick)}
        GroupUserNameTitleNode={renderTitleNode(groupInformationName)}
        {...cardProps}
      />
    )
  },
)
