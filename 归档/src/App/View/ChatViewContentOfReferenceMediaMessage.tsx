import React from "react"

import { DecryptImage } from "~/components/DecryptImage"
import { IMAGE_MESSAGE_LIMIT } from "~/constant"
import { Message } from "~/entities"
import { useMediaMessageInfo } from "~/hooks"
import { Grid } from "~/system"
import { makeFileUrl } from "~/utils"

type ChatViewContentOfReferenceMediaMessageProps = {
  message: Message
  onMessageClick: (e: React.MouseEvent, ...rest: any) => void
  onError?: (url: string) => void
}
/**
 * 媒体引用消息（图片|视频）
 * @param message
 * @param onMessageClick
 * @constructor
 */
const ChatViewContentOfReferenceMediaMessage: React.FC<ChatViewContentOfReferenceMediaMessageProps> = ({
  message,
  onMessageClick,
  onError,
}) => {
  const { generateMediaMessageInfo } = useMediaMessageInfo()

  const { displayPath } = generateMediaMessageInfo(message, IMAGE_MESSAGE_LIMIT.HEIGHT.MAX)

  return (
    <Grid
      container
      alignItems="center"
      overflow="hidden"
      sx={{ cursor: "pointer", p: 8 }}
      onClick={(e) => onMessageClick(e, message?.id)}
    >
      <DecryptImage
        detailPath={makeFileUrl(displayPath)}
        sx={{ maxWidth: "55px", maxHeight: "55px", width: "auto", height: "auto" }}
        onError={onError}
      />
    </Grid>
  )
}

export default ChatViewContentOfReferenceMediaMessage
