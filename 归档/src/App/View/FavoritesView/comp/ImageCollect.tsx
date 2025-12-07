import React, { useCallback } from "react"

import { Image } from "~/components/Image"
import { IMAGE_MESSAGE_LIMIT } from "~/constant"
import type { ImageMessageType, Message } from "~/entities"
import { useStopPropagation } from "~/hooks"
import { popupModule, setCollectDetailsModal } from "~/StateManager"
import { Grid } from "~/system"
import { makeFileUrl } from "~/utils"

type ImageCollectProps = {
  message: ImageMessageType
}
/**
 * 图片消息收藏
 * @constructor
 */
export const ImageCollect: React.FC<ImageCollectProps> = ({ message }) => {
  const onMessageClick = useCallback(
    (message: Message) => () => {
      if (!message || !message.id) return

      popupModule.dispatch(setCollectDetailsModal(message))
    },
    [],
  )
  const onMessageClickWithSP = useStopPropagation((e, message) => {
    onMessageClick(message)()
  })

  return (
    <Grid
      minWidth={IMAGE_MESSAGE_LIMIT.WIDTH.MIN}
      minHeight={IMAGE_MESSAGE_LIMIT.HEIGHT.MIN}
      maxWidth={IMAGE_MESSAGE_LIMIT.WIDTH.MAX}
      maxHeight={IMAGE_MESSAGE_LIMIT.HEIGHT.MAX}
      sx={{ cursor: "pointer", flexGrow: 0 }}
      xs={"auto"}
      borderRadius={8}
      overflow="hidden"
      onClick={(e) => {
        onMessageClickWithSP(e, message)
      }}
    >
      <Image
        src={makeFileUrl(message.body.iImg)}
        sx={{ width: "100%", height: "100%", maxHeight: "320px", maxWidth: "320px" }}
      />
    </Grid>
  )
}
