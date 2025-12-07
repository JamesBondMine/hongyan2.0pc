import React, { useCallback, useMemo } from "react"

import { Checkbox } from "~/components/Checkbox"
import type { FileMessageType, ImageMessageType, MessageStatus, User, VideoMessageType } from "~/entities"
import { Message, MessageSendFailedReason } from "~/entities"
import {
  useGetMessageStatus,
  useMessageStatusTypeValidator,
  useMultipleSelectedMessages,
  useMultipleSelectVisible,
  useResendMessage,
  useStopPropagation,
  useUpdateSelectedMessages,
} from "~/hooks"
import { Grid } from "~/system"
import { customDispatchEvent, customEvents } from "~/utils"
import { reUploadLocalMedia } from "~/utils/reUpload"
import { NormalMessage } from "~/utils/types"

import { MessageStatusIndicator } from "./MessageStatusIndicator"

/**
 * 发出去的消息卡片属性
 */
export type MessageCardOutgoingProps = {
  sender: User
  // 头像节点
  avatarNode: React.ReactNode
  // 消息状态
  status: MessageStatus
  // 文件上传中
  uploading: boolean
  // 内容节点
  children: React.ReactNode
  // 姓名节点
  nameNode?: React.ReactNode
  // 群主/管理员标识
  roleNode?: React.ReactNode
  // 消息
  message: Message
}

// 不能多选的消息类型
const messageTypes = ["GAME_STICKERS", "CARD", "NET_CALL", "FORWARD", "GROUP_NOTIFICATION"]

/**
 * 发出去的消息卡片
 *
 * @param props 发出去的消息卡片属性
 * @returns 发出去的消息卡片节点
 */
export const MessageCardOutgoing: React.FC<MessageCardOutgoingProps> = ({
  sender,
  avatarNode,
  children,
  status,
  uploading,
  nameNode,
  roleNode,
  message,
}) => {
  const selectedMessage = useMultipleSelectedMessages()
  const updateSelectedMessages = useUpdateSelectedMessages()
  const checked = useMemo(() => !!selectedMessage[message.id], [selectedMessage, message])

  const multipleSelectVisible = useMultipleSelectVisible()

  const toggleSelected = useStopPropagation(() => {
    if (messageTypes.includes(message.type)) return

    updateSelectedMessages(message as NormalMessage, !checked)
  })

  if (!children) {
    return null
  }

  return (
    <Grid
      className="zero-message-card-outgoing"
      container
      justifyContent="flex-end"
      flexWrap="nowrap"
      gap={6}
      px={20}
      pt={12}
      pb={20}
      bgcolor={multipleSelectVisible && checked ? "multipleSelect.selectBgColor" : ""}
      sx={{ cursor: multipleSelectVisible ? "pointer" : "" }}
      onClick={toggleSelected}
    >
      <Grid container flex={1} flexDirection="column" alignItems="flex-end">
        <Grid container>
          {roleNode && (
            <Grid container mb={4} mr={4}>
              {roleNode}
            </Grid>
          )}
          {nameNode && (
            <Grid container mb={4}>
              {nameNode}
            </Grid>
          )}
        </Grid>
        <Grid container justifyContent="flex-end" flexGrow={1} width="100%">
          {/* 消息状态指示器 */}
          <Grid container flexShrink={0} alignItems="flex-end" justifyContent="flex-end" mr={4}>
            {/* 视频和image的状态器在ChatViewContent中 */}
            {uploading || message.type === "VIDEO" || message.type === "IMAGE" ? null : (
              <MessageStatusIndicatorComponents message={message} />
            )}
          </Grid>
          {children}
        </Grid>
      </Grid>
      {/* 用户头像 */}
      <Grid container flexShrink={0}>
        {avatarNode}
      </Grid>
      {/* 消息多选、多选框 */}
      {multipleSelectVisible &&
      !messageTypes.includes(message.type) &&
      ![
        MessageSendFailedReason.NetWorkFailure,
        MessageSendFailedReason.NotFriendFailure,
        MessageSendFailedReason.BlockListFailure,
        MessageSendFailedReason.AccountCancellationsFailure,
      ].includes(status as number) ? (
        <Checkbox checked={checked} mt={11.5} />
      ) : null}
    </Grid>
  )
}

export const MessageStatusIndicatorComponents = (props: { message: Message }) => {
  const { message } = props
  const getMessageStatus = useGetMessageStatus()
  const status =
    getMessageStatus(message.id, message.readStatus, message.messageFailed) || Number(message.messageFailed) || 0
  const messageStatusTypeValidator = useMessageStatusTypeValidator()
  const { isNumberType, isLessZero } = messageStatusTypeValidator(status)
  const resendMessage = useResendMessage()

  const onMessageStatusIndicatorClick = useCallback(() => {
    if (isNumberType && isLessZero) {
      const newMessage = { ...message, timestamp: Date.now() }
      // message.timestamp = Date.now()

      // 图片/视频/文件 消息需要重新上传
      if (["VIDEO", "IMAGE", "FILE"].includes(newMessage.type)) {
        reUploadLocalMedia(newMessage as FileMessageType | VideoMessageType | ImageMessageType)

        return
      }

      // 其他消息直接重发
      const { isIBlockMessage, messageFailed, ...sendMessage } = message
      resendMessage(sendMessage)
      customDispatchEvent(customEvents.SCROLL_TO_BOTTOM)
    }
  }, [isNumberType, isLessZero, resendMessage, message])

  return (
    <MessageStatusIndicator
      onClick={onMessageStatusIndicatorClick}
      status={status}
      size={16}
      sx={{
        cursor: isNumberType && isLessZero && message.type !== "IMAGE" ? "pointer" : "revert",
        "& svg": { width: 14, height: 14 },
      }}
    />
  )
}
