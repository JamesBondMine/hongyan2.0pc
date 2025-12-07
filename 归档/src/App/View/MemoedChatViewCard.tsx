import React, { Dispatch, SetStateAction, useMemo } from "react"
import { useTranslation } from "react-i18next"

import { GROUP_SWITCH_ENUM } from "~/constant"
import { GroupMember, Message, MessageDirectionType, MessageSendFailedReason } from "~/entities"
import { session } from "~/session"
import { Grid, Link, PopupAnchor } from "~/system"
import { EntityId, formatInlineDate, isOnSameDay } from "~/utils"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ChatViewCard } from "./ChatView/ChatViewCard"

export type MemoedChatViewCardType = {
  // 当前展示的消息
  message: Message
  // 消息的索引
  index: number
  // 是否是好友会话
  isFriendConversation?: boolean
  // 上一条消息发送时间
  previousMessageTimestamp: number
  // 消息菜单
  messageMenuProps?: { anchor: PopupAnchor; message: Message }
  // 群成员数据
  groupMembers?: Record<EntityId, GroupMember>
  // 是否展示定位闪烁动画
  locationMessageBlinkAnimate: boolean
  // 发送邀请按钮被点击时的回调函数
  onSendInvitationClick: (e: React.MouseEvent) => void
  // 设置消息菜单
  setMessageMenuProps: Dispatch<SetStateAction<{ anchor: PopupAnchor; message: Message } | undefined>>
  // 右键菜单被点击时的回调函数
  onContextMenu: (e: React.MouseEvent) => void
  // 右键点击头像时的回调函数
  onAvatarContextMenu: (e: React.MouseEvent) => void
  // 设置是否完成闪烁动画
  setIsLocationBlink: React.Dispatch<React.SetStateAction<boolean>>
  // 设置是否完成定位
  setIsInitLocation: React.Dispatch<React.SetStateAction<boolean>>
  // 是否展示活跃积分等级
  isShowActivityLevel?: GROUP_SWITCH_ENUM
}

export const MemoedChatViewCard = React.memo((props: MemoedChatViewCardType) => {
  const {
    message,
    index,
    locationMessageBlinkAnimate,
    onSendInvitationClick,
    onContextMenu,
    onAvatarContextMenu,
    setIsLocationBlink,
    setIsInitLocation,
    isShowActivityLevel,
  } = props
  const { fromUserId, timestamp, type } = message
  const { t } = useTranslation()
  const { roleConfig: allowAddFriend } = useCurrentRoleConfigById("allowAddFriend")

  // 判断消息方向
  const direction = useMemo(() => {
    let isInComing: boolean

    if (type !== "NET_CALL") {
      isInComing = fromUserId !== session.userId
    } else {
      const { roomCreateUser } = message.body

      isInComing = roomCreateUser !== session.userId
    }

    return isInComing ? MessageDirectionType.INCOMING : MessageDirectionType.OUTGOING
  }, [fromUserId, message.body, type])

  // 判断是否显示时间和格式化时间
  const { time, status } = useMemo(() => {
    const time = !isOnSameDay(timestamp, props.previousMessageTimestamp) ? formatInlineDate(timestamp) : undefined
    const status = message.messageFailed

    return { time, status }
  }, [message.messageFailed, props.previousMessageTimestamp, timestamp])

  return (
    <Grid pb={0}>
      <ChatViewCard
        direction={direction}
        message={message}
        index={index}
        time={time}
        groupMembers={props.groupMembers}
        onContextMenu={onContextMenu}
        onAvatarContextMenu={onAvatarContextMenu}
        locationMessageBlinkAnimate={locationMessageBlinkAnimate}
        setIsLocationBlink={setIsLocationBlink}
        setIsInitLocation={setIsInitLocation}
        isShowActivityLevel={isShowActivityLevel}
      />
      {props.isFriendConversation && (
        <>
          {Number(status) === MessageSendFailedReason.NotFriendFailure && allowAddFriend?.configValue && (
            <Grid textAlign="center" typography="smaller" color="tips.foreground">
              {t("被删除好友发送消息提示，请先")}
              <Link sx={{ cursor: "pointer", color: "primary.main" }} onClick={onSendInvitationClick}>
                {t("添加好友")}
              </Link>
            </Grid>
          )}
          {Number(status) === MessageSendFailedReason.BlockListFailure && (
            <Grid textAlign="center" typography="smaller" color="tips.foreground">
              {message.isIBlockMessage
                ? t("你已将对方拉黑，无法发送消息。如需发送消息，请先将好友移除黑名单")
                : t("对方已拒绝接受你的消息")}
            </Grid>
          )}
          {Number(status) === MessageSendFailedReason.AccountCancellationsFailure && (
            <Grid textAlign="center" typography="smaller" color="tips.foreground">
              {t("该用户已注销")}
            </Grid>
          )}
        </>
      )}
    </Grid>
  )
})
