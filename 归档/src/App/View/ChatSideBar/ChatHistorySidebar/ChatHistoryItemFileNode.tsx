import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import NormalFileIcon from "~/App/Popup/SendFileConfirmationModal/NormalFileIcon"
import { FILE_TYPE } from "~/constant"
import { FileMessageType } from "~/entities"
import { useFlashToast, useGetGroupMember, useGetUserById, useStopPropagation } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { Box } from "~/system"
import { useTheme } from "~/theme"
import { formatFilesize, formatHighlightSearchKeyword, formatMessageDate, makeFileUrl } from "~/utils"
import { downloadFile } from "~/utils/downloadFile"

/**
 * 搜索文件消息属性
 */
export type ChatHistoryItemFileNodePropsType = {
  message: FileMessageType
  // 搜索关键词
  searchContent: string
}

/**
 * 搜索文件消息
 */
export function ChatHistoryItemFileNode(props: ChatHistoryItemFileNodePropsType) {
  const { message, searchContent } = props
  const {
    conversationType,
    targetId,
    fromUserId: senderId,
    timestamp: sentTime,
    senderName,
    body: messageContent,
  } = message
  const { t } = useTranslation()
  const { theme } = useTheme()
  const flashToast = useFlashToast()
  const stopPropagation = useStopPropagation()
  // 群聊时获取群 ID
  const groupId = conversationType === CONVERSATION_TYPE.GROUP ? targetId : undefined
  // 群成员信息
  const groupMember = useGetGroupMember(groupId, senderId)
  // 用户信息
  const userInfo = useGetUserById(targetId)
  // 文件类型
  const messageFileType = useMemo(() => {
    return messageContent.type || messageContent.name.split(".").pop() || messageContent.ext || FILE_TYPE.OTHER
  }, [messageContent])

  // 消息发送者，好友&群成员
  const messageShowNickname = useMemo(() => {
    if (conversationType === CONVERSATION_TYPE.GROUP) {
      return (
        groupMember?.title || groupMember?.remarks || groupMember?.nickname || groupMember?.username || senderName || ""
      )
    }

    if (userInfo?.disableStatus) return t("该用户已注销")

    return userInfo?.remarks || userInfo?.nickname || userInfo?.username || senderName || ""
  }, [groupMember, userInfo])

  // 消息发送时间
  const messageShowTime = useMemo(() => {
    return formatMessageDate(sentTime)
  }, [sentTime])

  // 消息展示标题
  const messageShowTitle = useMemo(() => {
    return formatHighlightSearchKeyword({ content: messageContent.name, searchText: searchContent })
  }, [messageContent, searchContent])

  // 点击下载
  const handleClickDownlad = () => {
    flashToast(t("下载中，请稍后"))
    const url = makeFileUrl(messageContent.path)
    downloadFile(url, messageContent.name)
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
      onClick={handleClickDownlad}
    >
      <NormalFileIcon fileType={messageFileType} />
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
        <Box display="flex" width="100%" alignItems="center">
          <Box
            title={messageContent.name}
            fontSize={14}
            color={theme.palette.mode === "dark" ? "#c2c5cc" : "#2e3033"}
            maxWidth={120}
            whiteSpace="nowrap"
            overflow="hidden"
            textOverflow="ellipsis"
            dangerouslySetInnerHTML={{ __html: messageShowTitle }}
          />
          <Box flexShrink={0} fontSize={12} color="#999999" marginLeft="auto">
            {messageShowTime}
          </Box>
        </Box>
        {/* 消息内容 */}
        <Box
          display="flex"
          width="100%"
          fontSize={12}
          color="#999999"
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
        >
          <Box>{formatFilesize(messageContent.size || 0)}</Box>
          <Box ml={6}>{messageShowNickname}</Box>
        </Box>
      </Box>
    </Box>
  )
}
