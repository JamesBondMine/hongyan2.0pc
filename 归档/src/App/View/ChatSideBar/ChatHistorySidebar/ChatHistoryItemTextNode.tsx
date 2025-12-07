import { cloneDeep } from "lodash"
import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { EntityAvatar } from "~/components"
import { AtMessage, TextMessage, UserDisableStatus } from "~/entities"
import { useGetGroupMember, useGetUserById } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { session } from "~/session"
import { deleteStateConversationMessages, updateLocationMessage } from "~/StateManager"
import { Box } from "~/system"
import { useTheme } from "~/theme"
import { formatHighlightSearchKeyword, formatMessageDate, renderTextMessageContent, replaceEmojiMark } from "~/utils"

const pickText = (...vals: Array<string | undefined | null>) =>
  vals.find((v) => v !== undefined && v !== null && v !== "") ?? undefined

/**
 * 搜索文本消息属性
 */
export type ChatHistoryItemTextNodePropsType = {
  message: TextMessage | AtMessage
  // 搜索关键词
  searchContent: string
}

/**
 * 搜索文本消息
 */
export function ChatHistoryItemTextNode(props: ChatHistoryItemTextNodePropsType) {
  const { message, searchContent } = props
  const {
    conversationType,
    type: messageType,
    targetId,
    timestamp: sentTime,
    fromUserId: senderId,
    senderAvatar,
    senderName,
    body: messageBody,
  } = message
  const { t } = useTranslation()
  const { theme } = useTheme()
  // 群聊时获取群 ID
  const groupId = conversationType === CONVERSATION_TYPE.GROUP ? targetId : undefined
  // 群成员信息
  const groupMember = useGetGroupMember(groupId, senderId)
  // 用户信息
  const userInfo = useGetUserById(senderId)

  // 消息发送者，好友&群成员
  const messageSendUserInfo = useMemo(() => {
    const isGroup = conversationType === CONVERSATION_TYPE.GROUP

    if (isGroup) {
      const nickname =
        pickText(groupMember?.remarks, groupMember?.nickname, groupMember?.title, groupMember?.userNickname) ??
        senderName

      return {
        id: senderId,
        avatar: groupMember?.avatar ?? senderAvatar,
        roleId: groupMember?.roleId,
        nickname,
      }
    }

    const isDisabled = Boolean(userInfo?.disableStatus)
    const nickname = isDisabled ? t("该用户已注销") : pickText(userInfo?.remarks, userInfo?.nickname) ?? senderName

    return {
      id: senderId,
      avatar: userInfo?.avatar ?? senderAvatar,
      roleId: userInfo?.roleId,
      nickname,
      onlineStatus: Boolean(userInfo?.onlineStatus),
      disableStatus: isDisabled ? UserDisableStatus.ACCOUNT_CANCELLATIONS : undefined,
    }
  }, [
    conversationType,
    groupMember?.avatar,
    groupMember?.nickname,
    groupMember?.remarks,
    groupMember?.roleId,
    groupMember?.title,
    groupMember?.userNickname,
    senderAvatar,
    senderId,
    senderName,
    t,
    userInfo?.avatar,
    userInfo?.disableStatus,
    userInfo?.nickname,
    userInfo?.onlineStatus,
    userInfo?.remarks,
    userInfo?.roleId,
  ])

  // 消息发送时间
  const messageSendTime = useMemo(() => {
    return formatMessageDate(sentTime)
  }, [sentTime])

  // 消息发送内容
  const messageSendContent = useMemo(() => {
    let messageText = ""

    switch (messageType) {
      case "TEXT":
        messageText = replaceEmojiMark(
          senderId !== session.userId ? messageBody.translate || messageBody.content : messageBody.content,
        )
        break
      case "AT":
        messageText = renderTextMessageContent({
          content: messageBody.translate || messageBody.content,
          atRecord: messageBody.atRecord,
          plainMapper: replaceEmojiMark,
        }).join("")
        break
    }

    // 搜索关键词高亮处理
    return formatHighlightSearchKeyword({ content: messageText, searchText: searchContent })
  }, [message, searchContent])

  // 点击定位到消息
  const handleClickToMessage = () => {
    // 触发列表定位
    updateLocationMessage(cloneDeep(message))
    // 清空会话内状态树消息
    deleteStateConversationMessages(message.conversationId)
  }

  return (
    <Box
      display="flex"
      alignItems="center"
      gap={8}
      padding={8}
      borderRadius={8}
      borderBottom="1px solid"
      borderColor={theme.palette.mode === "dark" ? "#1f2123" : "#e6e6e6"}
      sx={{ cursor: "pointer", ":hover": { bgcolor: "common.backgroundSelected" } }}
      onClick={handleClickToMessage}
    >
      <EntityAvatar size={32} entity={messageSendUserInfo} />
      <Box
        display="flex"
        flexDirection="column"
        flexGrow={1}
        justifyContent="space-between"
        minWidth={0}
        gap={8}
        overflow="hidden"
      >
        {/* 标题展示 */}
        <Box
          display="flex"
          fontSize={12}
          fontWeight={400}
          color={theme.palette.mode === "dark" ? "#c2c5cccc" : "#999999"}
          width="100%"
        >
          <Box
            title={messageSendUserInfo.nickname}
            maxWidth={120}
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
          >
            {messageSendUserInfo.nickname}
          </Box>
          <Box flexShrink={0} marginLeft="auto">
            {messageSendTime}
          </Box>
        </Box>
        {/* 消息内容 */}
        <Box
          width="100%"
          fontSize={13}
          color={theme.palette.mode === "dark" ? "#c2c5cccc" : "#333333"}
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
          dangerouslySetInnerHTML={{ __html: messageSendContent }}
        />
      </Box>
    </Box>
  )
}
