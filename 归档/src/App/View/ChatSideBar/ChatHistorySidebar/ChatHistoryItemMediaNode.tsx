import { useEffect, useState } from "react"

import uploadingImage from "~/components/assets/image-uploading.gif"
import { IMAGE_MESSAGE_LIMIT } from "~/constant"
import { ImageMessageType, VideoMessageType } from "~/entities"
import { useStopPropagation } from "~/hooks"
import { popupModule, setMessageDetailsModal } from "~/StateManager"
import { Box, Image } from "~/system"
import { useTheme } from "~/theme"
import { formatGeneralTimeDuration, generateMediaMessageInfo, MessageType, obtainMediaDecryptUrl } from "~/utils"

import { ReactComponent as PlayImage } from "../../assets/icon-play.svg"

/**
 * 搜索媒体消息属性
 */
export type ChatHistoryItemMediaNodePropsType = {
  message: ImageMessageType | VideoMessageType
}

/**
 * 搜索媒体消息
 */
export function ChatHistoryItemMediaNode(props: ChatHistoryItemMediaNodePropsType) {
  const { message } = props
  const { theme } = useTheme()
  // 图片加载中
  const [imageLoading, setImageLoading] = useState(true)
  // 解密图片地址
  const [imgUrl, setImgUrl] = useState<string>()
  // 媒体消息基本样式
  const { displayPath } = generateMediaMessageInfo(message, IMAGE_MESSAGE_LIMIT.HEIGHT.MAX)

  // 图片解密
  const handleImageDecrypt = async (imageUrl: string) => {
    try {
      // 兼容以前的加载方式
      const imgRes = await obtainMediaDecryptUrl(imageUrl)

      return setImgUrl(imgRes)
    } catch (error) {
      return setImgUrl("")
    }
  }

  // 显示图片预览
  const handleShowDetailModal = useStopPropagation(() => {
    // 详情弹窗
    popupModule.dispatch(setMessageDetailsModal(message.id))
  })

  // 初始化解密图片
  useEffect(() => {
    if (!displayPath) return

    handleImageDecrypt(displayPath)
  }, [displayPath])

  return (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="center"
      position="relative"
      borderRadius={4}
      overflow="hidden"
      width={68}
      height={68}
      border="1px solid"
      borderColor={theme.palette.mode === "dark" ? "#1f2123" : "#e6e6e6"}
      sx={{ cursor: "pointer" }}
      onClick={handleShowDetailModal}
    >
      {/* 图片显示 */}
      <Image
        src={imgUrl}
        data-src={displayPath}
        sx={{ maxWidth: "100%", maxHeight: "100%" }}
        onLoad={() => setImageLoading(false)}
        onError={() => setImageLoading(false)}
        data-x={JSON.stringify({ message })}
      />
      {/* loading */}
      {imageLoading && (
        <Box display="flex" alignItems="center" justifyContent="center" position="absolute">
          <Image src={uploadingImage} width={32} height={32} />
        </Box>
      )}
      {/* 视频播放按钮 */}
      {!imageLoading && message.type === MessageType.VIDEO && (
        <Box
          display="flex"
          flexDirection="column"
          alignItems="center"
          justifyContent="center"
          borderRadius={4}
          position="absolute"
          width="100%"
          height="100%"
          sx={{ background: "rgba(0, 0, 0, .5)" }}
        >
          <PlayImage />
          <Box fontSize={10} color="#fff">
            {formatGeneralTimeDuration(message.body.length)}
          </Box>
        </Box>
      )}
    </Box>
  )
}
