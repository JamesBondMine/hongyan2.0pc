import { styled } from "@mui/system"
import { main } from "@popperjs/core"
import React, { useMemo } from "react"

import type { TextMessage, Message } from "~/entities"
import { AtMessageRecordTypeItem } from "~/entities"
import { TextMessageObject } from "~/proto"
import { session } from "~/session"
import { Grid } from "~/system"
import { useTheme } from "~/theme"
import { replaceEmojiMark, getMessageFullContentOfAtTypeMessage } from "~/utils"

type TextCollectProps = {
  message: TextMessage
}
/**
 * 文本消息收藏
 * @constructor
 */
export const TextCollect: React.FC<TextCollectProps> = ({ message }) => {
  const { theme } = useTheme()

  const textMessage = message as TextMessageObject

  const messageContent = useMemo(() => {
    if ((message as Message).type === "AT") {
      return getMessageFullContentOfAtTypeMessage(textMessage)
    }

    if (message.fromUserId === session.userId) {
      return message.body.content
    }

    return message.body.translate || message.body.content
  }, [message])

  const EllipsisContainer = styled(Grid)`
    max-width: 450px;
    color: ${theme.palette.favorites.color};
    text-overflow: ellipsis;
    line-height: 26px;
    cursor: text;
    user-select: text;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
  `

  // 文本消息中有emoji表情图片，需要渲染为html
  return <EllipsisContainer dangerouslySetInnerHTML={{ __html: replaceEmojiMark(messageContent) }} />
}
