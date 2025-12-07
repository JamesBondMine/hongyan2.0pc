import { useKeyPress } from "ahooks"
import { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { Modal, SimpleMenu } from "~/components"
import { MEDIA_TYPE } from "~/constant"
import { useFlashToast } from "~/hooks"
import { PopupAnchor, Video } from "~/system"
import { getAspectRatio, Maybe } from "~/utils"
import { downloadFile } from "~/utils/downloadFile"
import { getCacheImgByUrl, getCacheMediaByUrl } from "~/utils/fileCache"
import { transcodeAudio } from "~/utils/videoTranscode"

import { DecryptImage } from "../DecryptImage"

type MediaDetailModalProps = {
  url: string
  width: number
  height: number
  type: MEDIA_TYPE | string
  setVisible: (flag: boolean) => void
}

/**
 * 媒体详情(图片|视频) Modal
 *
 */
export const MediaDetailModal: React.FC<MediaDetailModalProps> = ({ url, height, width, type, setVisible }) => {
  // 边距 = ((关闭图标宽度 = 24px) + 2 * (padding = 20px)) * 2
  const PADDING_OF_CONTAINER = 128
  const isVideo = type === MEDIA_TYPE.VIDEO
  const isImage = type === MEDIA_TYPE.IMAGE

  const { t } = useTranslation()
  const flashToast = useFlashToast()
  // 对话框设置和关闭对话框的函数
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const [cacheUrl, setCacheUrl] = useState(url)
  // 视频加载中
  const [videoLoading, setVideoLoading] = useState(true)
  // 转码相关状态
  const [isTranscoding, setIsTranscoding] = useState(false)
  const [hasTriedTranscode, setHasTriedTranscode] = useState(false)

  useEffect(() => {
    const loadFileCacheUrl = async () => {
      let _url: Maybe<string>

      if (isImage) {
        _url = await getCacheImgByUrl(url)
      } else if (isVideo) {
        _url = await getCacheMediaByUrl(url)
      }

      if (_url) {
        setCacheUrl(_url)
      }
    }

    loadFileCacheUrl()
  }, [url])

  const onDownLoad = useCallback(() => {
    flashToast(t("下载中，请稍后"))
    downloadFile(cacheUrl)
  }, [cacheUrl])
  useKeyPress("ESC", () => setVisible && setVisible(false))

  const onContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    e.preventDefault()
    const { clientX, clientY } = e
    setContextMenuAnchor({ anchorX: clientX, anchorY: clientY })
  }, [])

  const onClick = useCallback(() => {
    setContextMenuAnchor(undefined)
  }, [])
  /**
   * 处理视频转码（静默转码，用户无感知）
   */
  const handleTranscode = useCallback(async () => {
    if (!cacheUrl || isTranscoding || hasTriedTranscode) return

    try {
      setIsTranscoding(true)
      setHasTriedTranscode(true)

      // 从 fileUrl 获取 File 对象
      const response = await fetch(cacheUrl)
      const blob = await response.blob()
      const originalFileName = "video.mp4"
      const file = new File([blob], originalFileName, { type: blob.type || "video/mp4" })

      // 执行转码（不显示进度给用户）
      const transcodedFile = await transcodeAudio(file)

      // 创建新的 Blob URL
      const newFileUrl = URL.createObjectURL(transcodedFile)

      // 清理旧的 Blob URL
      if (cacheUrl.startsWith("blob:")) {
        URL.revokeObjectURL(cacheUrl)
      }

      // 更新 fileUrl
      setCacheUrl(newFileUrl)
    } catch (error) {
      console.error("[MessageDetailsModal] 转码失败:", error)
      setVideoLoading(false)
    } finally {
      setIsTranscoding(false)
    }
  }, [cacheUrl, isTranscoding, hasTriedTranscode, flashToast])

  const handleClose = () => setVisible(false)

  return (
    <>
      <Modal
        placementX="CENTER"
        placementY="MIDDLE"
        display="flex"
        alignItems="center"
        justifyContent="center"
        maxWidth={`calc(100vw - ${PADDING_OF_CONTAINER}px)`}
        maxHeight={`calc(100vh - ${PADDING_OF_CONTAINER}px)`}
        bgcolor={undefined}
        style={{ aspectRatio: getAspectRatio(width, height) }}
        stopPropagation={false}
        onClick={onClick}
        onClose={handleClose}
        zIndex={300}
        onContextMenu={onContextMenu}
        onClickAway={handleClose}
      >
        {isImage && (
          <DecryptImage detailPath={cacheUrl} sx={{ maxWidth: "100%", maxHeight: "100%", zIndex: isImage ? 250 : 0 }} />
        )}

        {isVideo && (
          <Video
            controls={true}
            autoPlay={true}
            src={cacheUrl}
            sx={{ maxWidth: "100%", maxHeight: "100%" }}
            muted={true}
            onLoadStart={() => setVideoLoading(true)}
            onLoadedData={() => setVideoLoading(false)}
            onError={(error) => {
              const videoElement = error.currentTarget as HTMLVideoElement
              const mediaError = videoElement.error

              // 错误代码 3 是解码失败，静默转码（不提示用户）
              if (mediaError && mediaError.code === 3 && !hasTriedTranscode && !isTranscoding) {
                // 保持 loading 状态，静默转码
                handleTranscode()
              } else {
                // 其他错误或转码后仍失败
                setVideoLoading(false)
              }
            }}
          />
        )}
      </Modal>
      <SimpleMenu
        sx={{ zIndex: 300, cursor: "pointer" }}
        translationKey="保存本地"
        anchor={contextMenuAnchor}
        setAnchor={setContextMenuAnchor}
        onClick={onDownLoad}
      />
    </>
  )
}
