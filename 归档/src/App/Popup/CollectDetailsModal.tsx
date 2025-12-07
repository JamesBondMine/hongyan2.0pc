import { useCallback, useEffect, useRef, useState } from "react"
import React from "react"
import { useTranslation } from "react-i18next"

import { Modal, SimpleMenu } from "~/components"
import { DecryptImage } from "~/components/DecryptImage"
import { DEFAULT_BUCKET_NAME_PREFIX } from "~/constant"
import { useMediaMessageInfo, useCollectDetailsModal, useFlashToast } from "~/hooks"
import { popupModule, setCollectDetailsModal } from "~/StateManager"
import { PopupAnchor, Video, Grid } from "~/system"
import { makeFileUrl, getAspectRatio } from "~/utils"
import { downloadFile } from "~/utils/downloadFile"
import { getCacheImgByUrl, getCacheMediaByUrl } from "~/utils/fileCache"

/**
 * 加载文件缓存URL的函数
 * @param message 消息对象
 * @returns 缓存后的URL
 */
const loadFileCacheUrl = async (message: any): Promise<string | null> => {
  if (!message || !["IMAGE", "VIDEO"].includes(message.type)) {
    return null
  }

  let url: string | undefined | null = message?.body?.path || message.body.name || ""

  if (!url) {
    return null
  }

  try {
    switch (message.type) {
      case "IMAGE":
        url = await getCacheImgByUrl(url)
        break
      case "VIDEO":
        url = await getCacheMediaByUrl(url)
        break
    }

    return url || null
  } catch (error) {
    console.error("=>(CollectDetailsModal.tsx) 加载文件缓存失败:", error)

    return null
  }
}

/**
 * 收藏列表模态对话框
 *
 * @returns 收藏列表模态对话框节点
 */
export const CollectDetailsModal: React.FC = () => {
  // 对话框设置和关闭对话框的函数
  const collectDetailsModal = useCollectDetailsModal()
  const { entity: message } = collectDetailsModal

  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const [defaultRotate, setDefaultRotate] = useState(0)
  const [defaultScale, setDefaultScale] = useState(1)

  const [fileUrl, setFileUrl] = useState("")
  const loadingRef = useRef(false)
  const currentMessageRef = useRef<any>(null)

  const { generateMediaMessageInfo } = useMediaMessageInfo()

  useEffect(() => {
    // 检查是否需要加载文件缓存
    if (!message || !["IMAGE", "VIDEO"].includes(message.type)) {
      setFileUrl("")

      return
    }

    // 防重复运行：如果正在加载或消息没有变化，则跳过
    const getMessageKey = (msg: any) => {
      if (!msg || !["IMAGE", "VIDEO"].includes(msg.type)) return ""

      const body = msg.body

      return `${msg.type}-${body?.path || body?.name || ""}`
    }

    const messageKey = getMessageKey(message)
    const currentMessageKey = getMessageKey(currentMessageRef.current)

    if (loadingRef.current || messageKey === currentMessageKey) {
      return
    }

    // 标记开始加载并记录当前消息
    loadingRef.current = true
    currentMessageRef.current = message

    const loadFile = async () => {
      try {
        const url = await loadFileCacheUrl(message)

        if (url) {
          setFileUrl(url)
        }
      } catch (error) {
        console.error("=>(CollectDetailsModal.tsx) 加载文件失败:", error)
      } finally {
        loadingRef.current = false
      }
    }

    loadFile()
  }, [message])

  const onDownLoad = useCallback(() => {
    if (!collectDetailsModal) {
      return
    }

    const { entity: message } = collectDetailsModal

    if (!message || (message.type !== "IMAGE" && message.type !== "VIDEO")) {
      return
    }

    flashToast(t("下载中，请稍后"))
    downloadFile(message.body.name || message.body.path)
  }, [collectDetailsModal])

  const unSetCollectDetailsModal = useCallback(() => {
    popupModule.dispatch(setCollectDetailsModal(undefined))
    setDefaultRotate(0)
    setDefaultScale(1)
  }, [])

  const onContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    e.preventDefault()
    const { clientX, clientY } = e
    setContextMenuAnchor({ anchorX: clientX, anchorY: clientY })
  }, [])

  const onClick = useCallback(() => {
    setContextMenuAnchor(undefined)
  }, [])

  if (!collectDetailsModal) {
    return null
  }

  if (!message || (message.type !== "IMAGE" && message.type !== "VIDEO")) {
    return null
  }

  const { name, path, width, height } = message.body

  // 边距 = ((关闭图标宽度 = 24px) + 2 * (padding = 20px)) * 2
  const PADDING_OF_CONTAINER = 128

  const { formatWidth, formatHeight } = generateMediaMessageInfo(
    message,
    document.body.offsetHeight - PADDING_OF_CONTAINER,
  )
  const isVideo = message.type === "VIDEO"

  // 保证视频消息首页图片的宽高比例
  const extraProps = isVideo
    ? {
        height: formatHeight,
        width: formatWidth,
      }
    : {}
  const detailPath = name?.startsWith(`/${DEFAULT_BUCKET_NAME_PREFIX}`) ? name : path || name

  const Clockwise = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    setDefaultRotate(defaultRotate + 90)
  }

  const Anticlockwise = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    setDefaultRotate(defaultRotate - 90)
  }

  const zoomIn = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    setDefaultScale(defaultScale + 0.5)
  }

  const zoomOut = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()

    if (defaultScale <= 0.5) return

    setDefaultScale(defaultScale - 0.5)
  }

  return (
    <>
      <Modal
        // anchorX={anchorX}
        // anchorY={anchorY}
        placementX="CENTER"
        placementY="MIDDLE"
        display="flex"
        alignItems="center"
        justifyContent="center"
        maxWidth={`calc(100vw - ${PADDING_OF_CONTAINER}px)`}
        maxHeight={`calc(100vh - ${PADDING_OF_CONTAINER}px)`}
        flexDirection="column"
        bgcolor={undefined}
        style={{ aspectRatio: getAspectRatio(width, height) }}
        stopPropagation={false}
        onClick={onClick}
        onClose={unSetCollectDetailsModal}
        onContextMenu={onContextMenu}
        onClickAway={unSetCollectDetailsModal}
        onZoomIn={zoomIn}
        onZoomOut={zoomOut}
        onAnticlockwise={Anticlockwise}
        onClockwise={Clockwise}
        // {...collectDetailsModalProps}
      >
        {message.type === "IMAGE" && (
          <Grid
            sx={{
              height: `${50 * defaultScale}vh`,
              width: `${50 * defaultScale}vw`,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              transform: `rotate(${defaultRotate}deg) `,
            }}
          >
            <DecryptImage
              detailPath={makeFileUrl(detailPath)}
              sx={{
                maxWidth: "100%",
                maxHeight: "100%",
                zIndex: 250,
                transform: `rotate(${defaultRotate}deg) scale(${defaultScale})`,
              }}
              isZoom={true}
            />
          </Grid>
        )}
        {message.type === "VIDEO" && (
          <Grid
            sx={{
              height: `${50 * defaultScale}vh`,
              width: `${50 * defaultScale}vw`,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              transform: `rotate(${defaultRotate}deg) `,
            }}
          >
            <Video
              controls={true}
              autoPlay={true}
              src={fileUrl}
              sx={{
                maxWidth: "100%",
                maxHeight: "100%",
              }}
            />
          </Grid>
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
