import React, { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { ContextMenu, ContextMenuItem, Modal } from "~/components"
import { DecryptImage } from "~/components/DecryptImage"
import { ShowLoading } from "~/components/Loading"
import { useFlashToast, useMessageById } from "~/hooks"
import { TextMessageObject } from "~/proto"
import { popupModule, setMessageDetailsModal } from "~/StateManager"
import { Grid, PopupAnchor, Video } from "~/system"
import { canvasImageCopy, EntityId, Maybe } from "~/utils"
import { downloadFile } from "~/utils/downloadFile"
import { getCacheImgByUrl, getCacheMediaByUrl } from "~/utils/fileCache"
import { transcodeAudio } from "~/utils/videoTranscode"

/**
 * 消息详情模态对话框
 *
 * @returns 消息详情模态对话框节点
 */

const SCALE_CONSTANT = 0.2
const ROTATE_CONSTANT = 90
const MIN_SCALE = 0.5
const MAX_SCALE = 10

export const MessageDetailsModal: React.FC<{ messageId: EntityId }> = ({ messageId }) => {
  // 对话框设置和关闭对话框的函数
  const message = useMessageById(String(messageId))
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const [rotate, setRotate] = useState(0)
  const [scale, setScale] = useState(1)
  const [fileUrl, setFileUrl] = useState("")
  // 视频加载中
  const [videoLoading, setVideoLoading] = useState(true)
  // 转码相关状态
  const [isTranscoding, setIsTranscoding] = useState(false)
  const [hasTriedTranscode, setHasTriedTranscode] = useState(false)
  // 拖拽相关状态
  const [isDragging, setIsDragging] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })

  useEffect(() => {
    if (!message || !["IMAGE", "VIDEO"].includes(message.type)) return

    const loadFileCacheUrl = async () => {
      // @ts-ignore
      let url: Maybe<string> = (message?.body?.path || message.body.name || "") as string

      switch (message.type) {
        case "IMAGE":
          url = await getCacheImgByUrl(url)
          break
        case "VIDEO":
          url = await getCacheMediaByUrl(url)
          break
      }

      if (url) {
        setFileUrl(url)
      }
    }

    loadFileCacheUrl()
  }, [message])

  // 处理拖拽的全局事件监听
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return

      const deltaX = e.clientX - dragStart.x
      const deltaY = e.clientY - dragStart.y

      setPosition({
        x: position.x + deltaX,
        y: position.y + deltaY,
      })

      setDragStart({ x: e.clientX, y: e.clientY })
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    if (isDragging) {
      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove)
      document.removeEventListener("mouseup", handleMouseUp)
    }
  }, [isDragging, dragStart, position])

  // 当缩放小于等于1时，重置位置
  useEffect(() => {
    if (scale <= 1) {
      setPosition({ x: 0, y: 0 })
    }
  }, [scale])

  // 处理鼠标滚轮缩放
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      // 检查是否在图片/视频预览区域
      const target = e.target as HTMLElement
      const isInModal = target.closest(".zero-modal")

      if (!isInModal) return

      e.preventDefault()

      // deltaY > 0 表示向下滚动（缩小），< 0 表示向上滚动（放大）
      const delta = e.deltaY > 0 ? -SCALE_CONSTANT : SCALE_CONSTANT
      const newScale = scale + delta

      // 限制缩放范围
      if (newScale >= MIN_SCALE && newScale <= MAX_SCALE) {
        setScale(newScale)
      }
    }

    // 添加事件监听，使用 passive: false 以允许 preventDefault
    document.addEventListener("wheel", handleWheel, { passive: false })

    return () => {
      document.removeEventListener("wheel", handleWheel)
    }
  }, [scale])

  /**
   * 处理视频转码（静默转码，用户无感知）
   */
  const handleTranscode = useCallback(async () => {
    if (!fileUrl || isTranscoding || hasTriedTranscode) return

    try {
      setIsTranscoding(true)
      setHasTriedTranscode(true)

      // 从 fileUrl 获取 File 对象
      const response = await fetch(fileUrl)
      const blob = await response.blob()
      const originalFileName = message?.type === "VIDEO" ? (message.body.name as string) || "video.mp4" : "video.mp4"
      const file = new File([blob], originalFileName, { type: blob.type || "video/mp4" })

      // 执行转码（不显示进度给用户）
      const transcodedFile = await transcodeAudio(file)

      // 创建新的 Blob URL
      const newFileUrl = URL.createObjectURL(transcodedFile)

      // 清理旧的 Blob URL
      if (fileUrl.startsWith("blob:")) {
        URL.revokeObjectURL(fileUrl)
      }

      // 更新 fileUrl
      setFileUrl(newFileUrl)
    } catch (error) {
      console.error("[MessageDetailsModal] 转码失败:", error)
      setVideoLoading(false)
    } finally {
      setIsTranscoding(false)
    }
  }, [fileUrl, isTranscoding, hasTriedTranscode, message, flashToast])

  const onDownLoad = useCallback(async () => {
    if (!message) {
      return
    }

    if (!message || (message.type !== "IMAGE" && message.type !== "VIDEO")) {
      return
    }

    flashToast(t("下载中，请稍后"))
    const fileName = message.body.name.split("/").pop()

    if (message.type === "IMAGE") {
      downloadFile(fileUrl || message.body.path || message.body.name, fileName)
      // downloadFile(message.body.path || message.body.name)
    } else if (message.type === "VIDEO") {
      downloadFile(fileUrl || message.body.name || message.body.path, fileName)
      // downloadFile(message.body.name || message.body.path)
    }
  }, [fileUrl, message, flashToast, t])

  const onCopy = useCallback(async () => {
    if (!message) {
      return
    }

    try {
      if (message.type === "IMAGE") {
        // 使用优化的图片复制功能
        const url = message.body.path || message.body.name
        await canvasImageCopy(url)

        return
      }

      const { body } = message as TextMessageObject

      const content = body.content

      navigator.clipboard.writeText(content)
    } catch (e) {
      console.log(e)
    }
  }, [message])

  const unsetMessageDetailsModal = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.stopPropagation()

      // 清理 Blob URL，防止内存泄漏
      if (fileUrl && fileUrl.startsWith("blob:")) {
        URL.revokeObjectURL(fileUrl)
      }

      popupModule.dispatch(setMessageDetailsModal(undefined))
      setContextMenuAnchor(undefined)
      setRotate(0)
      setScale(1)
      setPosition({ x: 0, y: 0 })
      setIsDragging(false)
    },
    [fileUrl],
  )

  const onContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    e.preventDefault()
    const { clientX, clientY } = e
    setContextMenuAnchor({ anchorX: clientX, anchorY: clientY })
  }, [])

  const onClick = useCallback(() => {
    setContextMenuAnchor(undefined)
  }, [])

  if (!message) {
    return null
  }

  if (!message || (message.type !== "IMAGE" && message.type !== "VIDEO")) {
    return null
  }

  // const { name, path, width, height } = message.body

  // TODO: 这个逻辑处理我不知道还要不要的？
  // const detailPath = name?.startsWith(`/${DEFAULT_BUCKET_NAME_PREFIX}`) ? name : path || name

  const Clockwise = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    setRotate(rotate + ROTATE_CONSTANT)
  }

  const Anticlockwise = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    setRotate(rotate - ROTATE_CONSTANT)
  }

  const onZoomIn = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()

    const newScale = scale + SCALE_CONSTANT

    if (newScale > MAX_SCALE) return

    setScale(newScale)
  }

  const onZoomOut = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()

    const newScale = scale - SCALE_CONSTANT

    if (newScale < MIN_SCALE) return

    setScale(newScale)
  }

  const onScaleChange = (value: number) => {
    setScale(value)
  }

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    // 只在放大状态下才允许拖拽
    if (scale > 1) {
      e.stopPropagation()
      setIsDragging(true)
      setDragStart({ x: e.clientX, y: e.clientY })
    }
  }

  return (
    <>
      <Modal
        placementX="CENTER"
        placementY="MIDDLE"
        // display="flex"
        // alignItems="center"
        // justifyContent="center"
        // flexDirection="column"
        // maxWidth={`calc(100vw - ${PADDING_OF_CONTAINER}px)`}
        // maxHeight={`calc(100vh - ${PADDING_OF_CONTAINER}px)`}
        bgcolor={undefined}
        // style={{ aspectRatio: getAspectRatio(width, height) }}
        stopPropagation={false}
        onClick={onClick}
        onClose={unsetMessageDetailsModal}
        onContextMenu={onContextMenu}
        // onClickAway={unsetMessageDetailsModal}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onAnticlockwise={Anticlockwise}
        onClockwise={Clockwise}
        scale={scale}
        onScaleChange={onScaleChange}
        minScale={MIN_SCALE}
        maxScale={MAX_SCALE}
        overflow="unset"
      >
        {message.type === "IMAGE" && (
          <Grid
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              transform: `translate(${position.x}px, ${position.y}px) rotate(${rotate}deg) scale(${scale})`,
              cursor: scale > 1 ? (isDragging ? "grabbing" : "grab") : "default",
              userSelect: "none",
            }}
            onMouseDown={onMouseDown}
          >
            <DecryptImage
              detailPath={fileUrl}
              isZoom={true}
              sx={{
                maxWidth: "80vw",
                maxHeight: "70vh",
                zIndex: 250,
                pointerEvents: "none",
              }}
            />
          </Grid>
        )}
        {message.type === "VIDEO" && (
          <>
            {/* loading状态（包含转码过程） */}
            {(videoLoading || isTranscoding) && <ShowLoading />}
            <Grid
              sx={{
                // height: "50vh",
                // width: "50vw",
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                transform: `translate(${position.x}px, ${position.y}px) rotate(${rotate}deg) scale(${scale})`,
                cursor: scale > 1 ? (isDragging ? "grabbing" : "grab") : "default",
                userSelect: "none",
              }}
              onMouseDown={onMouseDown}
            >
              <Video
                key={fileUrl}
                controls={true}
                autoPlay={true}
                muted={true}
                src={fileUrl}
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
                sx={{
                  maxWidth: "80vw",
                  maxHeight: "80vh",
                  pointerEvents: scale > 1 ? "none" : "auto",
                }}
              />
            </Grid>
          </>
        )}
      </Modal>
      <ContextMenu setAnchor={setContextMenuAnchor} anchor={contextMenuAnchor} style={{ zIndex: 200 }}>
        <Grid container flexDirection="column" p={10} gap={6}>
          <ContextMenuItem onClick={onDownLoad}>{t("保存本地")}</ContextMenuItem>
          <ContextMenuItem onClick={onCopy}>{t("复制")}</ContextMenuItem>
        </Grid>
      </ContextMenu>
    </>
  )
}
