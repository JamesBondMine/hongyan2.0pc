import React, { useCallback, useMemo } from "react"

import { DecryptImage } from "~/components/DecryptImage"
import { IMAGE_MESSAGE_LIMIT } from "~/constant"
import type { Message } from "~/entities"
import { useStopPropagation } from "~/hooks"
import { popupModule, setCollectDetailsModal } from "~/StateManager"
import { Grid } from "~/system"
import { makeFileUrl } from "~/utils"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"

import { ReactComponent as PlayImage } from "../../ChatViewContent/assets/image-play.svg"

/**
 * 视频消息收藏
 * @constructor
 */
export const MediaCollect: React.FC<Record<string, Message>> = ({ message }) => {
  const onMessageClick = useCallback(
    (message: Message) => () => {
      if (!message?.id) return

      popupModule.dispatch(setCollectDetailsModal(message))
    },
    [],
  )
  const onMessageClickWithSP = useStopPropagation((e, message) => {
    onMessageClick(message)()
  })

  const detailPath = useMemo(() => {
    let str = ""
    const { body } = message
    const { iImg, path, name, cImg } = body as {
      ext?: string
      height?: number
      width?: number
      iImg?: string
      name?: string
      size?: number
      path?: string
      cImg?: string
    }

    if (iImg && iImg !== "null") {
      str = iImg
    }

    const newStr = cImg || str || path || name

    return newStr ? newStr : ""
  }, [message])

  // 收藏图片加载失败，上报日志
  const onImageError = (url: string) => {
    delayLogReport("收藏-图片加载失败", { message, url, pathname: window.location.href }, LOG_TYPE.CUSTOM)
  }

  return (
    <Grid
      container={true}
      alignItems="center"
      justifyContent="center"
      position="relative"
      minWidth={IMAGE_MESSAGE_LIMIT.WIDTH.MIN}
      minHeight={IMAGE_MESSAGE_LIMIT.HEIGHT.MIN}
      borderRadius={8}
      overflow="hidden"
      maxWidth={IMAGE_MESSAGE_LIMIT.WIDTH.MAX}
      maxHeight={IMAGE_MESSAGE_LIMIT.HEIGHT.MAX}
      sx={{ cursor: "pointer", flexGrow: 0 }}
      xs={"auto"}
      onClick={(e) => {
        onMessageClickWithSP(e, message)
      }}
    >
      <DecryptImage
        detailPath={makeFileUrl(detailPath)}
        sx={{ maxWidth: "80px", maxHeight: "80px", width: "auto", height: "auto" }}
        onError={onImageError}
      />
      {message.type === "VIDEO" && (
        <Grid container={true} alignItems="center" justifyContent="center" position="absolute">
          <PlayImage />
        </Grid>
      )}
    </Grid>
  )
}
