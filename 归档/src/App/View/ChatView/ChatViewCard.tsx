import React, { useEffect, useMemo, useRef } from "react"
import { useTranslation } from "react-i18next"

import { FriendsViewCard } from "~/App/View/FriendsViewCard"
import { NotificationMessageContent } from "~/App/View/NotificationMessageContent"
import { EntityAvatar, MessageCardIncoming, MessageCardOutgoing, Tag, TagColor } from "~/components"
import { GROUP_SWITCH_ENUM } from "~/constant"
import type { GroupMember, Message, User } from "~/entities"
import { MessageDirectionType } from "~/entities"
import {
  useGetConversationUser,
  useGetMessageStatus,
  useGetNotificationContent,
  useGetUserDisplayName,
  useIsFileMessageUploading,
  useRecallMessage,
} from "~/hooks"
import { SvgIcon } from "~/icons"
import { CONVERSATION_TYPE } from "~/proto"
import { MESSAGE_STATUS } from "~/services/java/biz-sdk/MessageService"
import { session } from "~/session"
import { useMessageModel } from "~/StateManager"
import { operateGroupActivityLevelModal } from "~/StateManager/Popup/processor"
import { Box, Grid, styled } from "~/system"
import { EntityId, formatMessageInfoDate, getMemberLevelByScore } from "~/utils"
import { NormalMessage, OnContextMenuType } from "~/utils/types"

import { ChatViewContent } from "../ChatViewContent/ChatViewContent"

// 闪烁背景动画
const blinkAnimationBox = styled("div")(
  () => `
    @keyframes blink {
      0%, 100% {
        background-color: transparent;
      }
      50% {
        background-color: rgba(71, 145, 255, 0.1);
      }
    }
    animation: blink .8s linear 3;
`,
)

/**
 * 聊天视图卡片属性
 */
export type ChatViewCardProp = {
  // 消息发送方向
  direction: MessageDirectionType
  // 消息
  message: Message
  // 时间文本，可选
  time?: string
  // 当前index
  index: number
  // 群成员
  groupMembers?: Record<EntityId, GroupMember>
  // 是否展示定位闪烁动画
  locationMessageBlinkAnimate: boolean
  // 右键菜单回调
  onContextMenu: OnContextMenuType
  // 头像右键菜单回调
  onAvatarContextMenu: (e: React.MouseEvent) => void
  // 设置是否完成闪烁动画
  setIsLocationBlink: React.Dispatch<React.SetStateAction<boolean>>
  // 设置是否完成定位
  setIsInitLocation: React.Dispatch<React.SetStateAction<boolean>>
  // 是否展示活跃积分等级
  isShowActivityLevel?: GROUP_SWITCH_ENUM
}

/**
 * 聊天视图卡片
 *
 * @param props 聊天视图卡片属性
 * @returns 聊天视图卡片节点
 */
export const ChatViewCard: React.FC<ChatViewCardProp> = React.memo(
  ({
    direction,
    message,
    index,
    time,
    groupMembers,
    locationMessageBlinkAnimate,
    onContextMenu,
    onAvatarContextMenu,
    setIsLocationBlink,
    setIsInitLocation,
    isShowActivityLevel = GROUP_SWITCH_ENUM.CLOSE,
  }) => {
    const { t } = useTranslation()
    const user = useGetConversationUser(message?.conversationId, message.fromUserId)
    const { generateReCallMessage } = useRecallMessage()
    const getNotificationContent = useGetNotificationContent()

    const notificationNode = useMemo(() => {
      // 撤回消息
      const isRecallMessage = message.type === "RECALL" || message.recallStatus === MESSAGE_STATUS.RECALL

      if (isRecallMessage) {
        return <NotificationMessageContent direct={true} content={generateReCallMessage(message)} />
      }

      // 系统通知消息
      if (message.type === "NOTIFICATION") {
        const content = getNotificationContent(message)

        if (content && !groupMembers) {
          return <NotificationMessageContent content={content} />
        }

        if (!content || !groupMembers) return

        // if (message.body.event.type === "GROUP_EDIT_ANNOUNCEMENT") {
        //   // 群公告消息特殊处理
        //   const user = getUserById(message.fromUserId)
        //   const nickname = user?.remarks || user?.nickname || user?.username || (message as Message)?.senderName
        //   const info = t("管理员编辑群公告系统消息", {
        //     operator: "",
        //   })

        //   return (
        //     <Box key={index} component="span">
        //       <Box component="span">{t("左引号")}</Box>
        //       <Box sx={{ color: "messageContent.atFragmentForeground" }} component="span">
        //         {nickname || impossibleNickName}
        //       </Box>
        //       <Box component="span">{t("右引号")}</Box>
        //       <Box component="span">{info}</Box>
        //     </Box>
        //   )
        // }

        return <NotificationMessageContent content={content} records={groupMembers} />
      }

      // 红包通知消息
      if (session.isShowWallet && message.type === "RED_PACKET") {
        return (
          <>
            <SvgIcon type="icon-red-packet" size={16} />
            <Box component="span" ml={4}>
              {t("收到一个红包，请在手机上查看")}
            </Box>
          </>
        )
      }

      return null
    }, [message, generateReCallMessage, getNotificationContent, groupMembers])

    // 获取当前消息文件上传状态和消息状态
    const isFileMessageUploading = useIsFileMessageUploading()
    const getMessageStatus = useGetMessageStatus()
    const getUserDisplayName = useGetUserDisplayName()

    // 闪烁动画监听
    const animationRef = useRef<HTMLDivElement>(null)
    // 会话定位消息
    const locationMessage = useMessageModel("locationMessage")
    // 动画开始触发事件
    const triggerAnimationStartExecute = () => {
      const element = animationRef.current

      if (element) {
        element.removeEventListener("animationstart", triggerAnimationStartExecute)
      }

      setIsInitLocation(true)
    }
    // 动画结束触发事件
    const triggerAnimationEndExecute = () => {
      const element = animationRef.current

      if (element) {
        element.removeEventListener("animationend", triggerAnimationEndExecute)
      }

      setIsLocationBlink(true)
    }

    useEffect(() => {
      if (!locationMessage) return

      const element = animationRef.current

      if (!element) return

      element.addEventListener("animationstart", triggerAnimationStartExecute)
      element.addEventListener("animationend", triggerAnimationEndExecute)
    }, [locationMessage, animationRef.current])

    // 消息发送者
    const sender = useMemo(() => {
      if (
        message.conversationType === CONVERSATION_TYPE.GROUP &&
        message.senderGroupMemberInfo &&
        !message.senderGroupMemberInfo.id
      ) {
        const { fromUserId, senderName, senderAvatar } = message

        return {
          ...user,
          ...message.senderGroupMemberInfo,
          id: fromUserId,
          nickname: user?.nickname || senderName,
          username: user?.username || senderName,
          avatar: user?.avatar || senderAvatar,
        } as User
      }

      // 好友备注优先级最高
      return {
        ...user,
        ...message.senderGroupMemberInfo,
        remarks: user?.remarks || message.senderGroupMemberInfo?.remarks || "",
      } as User
    }, [user, message])

    const senderName = useMemo(() => {
      if (!sender) return null

      return (
        <Box
          fontSize={13}
          color={"userInfoCard.foregroundContent"}
          width={"100%"}
          overflow="hidden"
          whiteSpace="nowrap"
          textOverflow="ellipsis"
        >
          {getUserDisplayName(sender)}
        </Box>
      )
    }, [sender])

    const senderRole = useMemo(() => {
      if (!sender) return null

      let showColor: TagColor = "NORMAL"
      let showRoleName = ""
      let showLevelName = ""

      if (sender?.role === "OWNER") {
        showColor = "PRIMARY"
        showRoleName = t("群主")
      } else if (sender?.role === "ADMIN") {
        showColor = "SECONDARY"
        showRoleName = t("管理员")
      }

      if (!sender.isRobot) {
        showLevelName = getMemberLevelByScore({ score: sender.activityScore, isShowActivityLevel })
      }

      if (!showRoleName && !showLevelName) return null

      return (
        <Tag color={showColor}>
          <Grid container gap={8}>
            {showLevelName && (
              <Box
                sx={{ cursor: "pointer" }}
                onClick={(e) => {
                  e.stopPropagation()
                  operateGroupActivityLevelModal(message.targetId + "-" + session.userId)
                }}
              >
                {showLevelName}
              </Box>
            )}
            {showRoleName && <Box>{showRoleName}</Box>}
          </Grid>
        </Tag>
      )
    }, [sender, message, isShowActivityLevel])

    // 展示发送的文本消息
    const renderTextMessage = useMemo(() => {
      return (
        <Grid
          container
          flexDirection={"column"}
          flexGrow={message.type === "VIDEO" || message.type === "IMAGE" ? 1 : 0}
          alignItems={direction === "INCOMING" ? "flex-start" : "flex-end"}
          sx={{ marginBottom: -18 }}
        >
          <ChatViewContent direction={direction} index={index} message={message} onContextMenu={onContextMenu} />
          <Box sx={{ mt: "3px", color: "#999", fontSize: 12 }}>{formatMessageInfoDate(message?.timestamp)}</Box>
        </Grid>
      )
    }, [direction, index, message])

    // 忽略删除消息、不是系统通知的空消息、撤回消息，并确保发送方存在
    // 消息撤回后会变成空消息，撤回后的空消息会渲染撤回提示，撤回消息不再单独渲染，
    if (!notificationNode && (message.type === "DELETE" || message.type === "NULL")) return <Grid pt={1} />

    //@ts-ignore
    // const isGroupAnnouncement = message.body?.event?.type === "GROUP_EDIT_ANNOUNCEMENT"

    const renNormalMessage = () => {
      if (direction === "INCOMING") {
        return (
          <MessageCardIncoming
            avatarNode={
              <FriendsViewCard
                user={sender}
                showTitle={false}
                alignItems={"flex-start"}
                avatarNodeProps={{ onContextMenu: onAvatarContextMenu }}
                gap={0}
              />
            }
            roleNode={senderRole}
            nameNode={senderName}
            message={message as NormalMessage}
          >
            {renderTextMessage}
          </MessageCardIncoming>
        )
      }

      return (
        <MessageCardOutgoing
          sender={sender}
          status={getMessageStatus(message.id, message.readStatus) || Number(message.messageFailed) || 0}
          uploading={isFileMessageUploading(message.id)}
          avatarNode={<EntityAvatar entity={sender} size={32} />}
          roleNode={senderRole}
          nameNode={senderName}
          message={message}
        >
          {renderTextMessage}
        </MessageCardOutgoing>
      )
    }

    const renMessagesInfo = () => {
      // 群公告类型的消息需要显示群公告的提示和公告
      // if (notificationNode && isGroupAnnouncement) {
      //   return (
      //     <>
      //       <Grid
      //         container
      //         alignItems="center"
      //         justifyContent="center"
      //         color="text.foreground"
      //         typography="friendChatViewTime"
      //       >
      //         {notificationNode}
      //       </Grid>
      //       {renNormalMessage()}
      //     </>
      //   )
      // }

      // 不是群公告类型的通知消息只显示通知信息
      if (notificationNode) {
        return (
          <Grid
            container
            alignItems="center"
            justifyContent="center"
            color="text.foreground"
            typography="friendChatViewTime"
          >
            {notificationNode}
          </Grid>
        )
      }

      return renNormalMessage()
    }

    return (
      <Grid
        container
        flexDirection="column"
        flexWrap="nowrap"
        pt={20}
        sx={{
          "& .zero-message-card-incoming em": {
            color: "messageContent.atFragmentForeground",
          },
          maxWidth: "100%",
        }}
      >
        {time && (
          <Grid container justifyContent="center" color="text.foreground" typography="friendChatViewTime" pb={8}>
            {time}
          </Grid>
        )}
        <Box ref={animationRef} component={locationMessageBlinkAnimate ? blinkAnimationBox : "div"}>
          {renMessagesInfo()}
        </Box>
      </Grid>
    )
  },
)
