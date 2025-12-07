import React, { useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Modal, SimpleMenu } from "~/components"
import { DecryptImage } from "~/components/DecryptImage"
import { useFlashToast } from "~/hooks"
import { Grid, PopupAnchor, Video } from "~/system"
import { downloadFile } from "~/utils/downloadFile"
import { getCacheImgByUrl, getCacheMediaByUrl } from "~/utils/fileCache"

/**
 * 消息详情模态对话框
 *
 * @returns 消息详情模态对话框节点
 */

// 边距 = ((关闭图标宽度 = 24px) + 2 * (padding = 20px)) * 2
// const PADDING_OF_CONTAINER = 128
const SCALE_CONSTANT = 0.2
const ROTATE_CONSTANT = 90

type Props = {
  fileObject: any
  setVisible: (flag: boolean) => void
}
export const ChildMessageDetailsModal = (props: Props) => {
  // 对话框设置和关闭对话框的函数
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const { fileObject, setVisible } = props
  const messageDetailsModal = fileObject
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const [rotate, setRotate] = useState(0)
  const [scale, setScale] = useState(1)
  const [cacheUrl, setCacheUrl] = useState(messageDetailsModal.url)
  const loadingRef = useRef(false)
  const currentMessageRef = useRef<any>(null)
  useEffect(() => {
    const loadFileCacheUrl = async () => {
      if (!messageDetailsModal || !messageDetailsModal.url) {
        return
      }

      // 防重复运行：如果正在加载或消息没有变化，则跳过
      const getMessageKey = (msg: any) => {
        if (!msg || !["image", "video"].includes(msg.type)) return ""

        return `${msg.type}-${msg.url || ""}`
      }

      const messageKey = getMessageKey(messageDetailsModal)
      const currentMessageKey = getMessageKey(currentMessageRef.current)

      if (loadingRef.current || messageKey === currentMessageKey) {
        return
      }

      // 标记开始加载并记录当前消息
      loadingRef.current = true
      currentMessageRef.current = messageDetailsModal
      let _url = cacheUrl

      try {
        const urlObj = new URL(messageDetailsModal.url)
        _url = urlObj.pathname
      } catch (e) {
        console.log("合并消息url 解析异常", messageDetailsModal)
      }

      if (messageDetailsModal.type === "image") {
        _url = await getCacheImgByUrl(_url)
      } else if (messageDetailsModal.type === "video") {
        _url = await getCacheMediaByUrl(_url)
      }

      if (_url) {
        setCacheUrl(_url)
      }
    }

    loadFileCacheUrl()
  }, [messageDetailsModal])

  const onDownLoad = useCallback(() => {
    if (!messageDetailsModal) {
      return
    }

    if (!messageDetailsModal || (messageDetailsModal.type !== "image" && messageDetailsModal.type !== "video")) {
      return
    }

    flashToast(t("下载中，请稍后"))
    downloadFile(cacheUrl, undefined, true)
  }, [messageDetailsModal])

  const unsetMessageDetailsModal = useCallback(() => {
    // popupModule.dispatch(setMessageDetailsModal(undefined))
    // setContextMenuAnchor(undefined)
    setVisible(false)
    setRotate(0)
    setScale(1)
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

  if (!messageDetailsModal) {
    return null
  }

  if (!messageDetailsModal || (messageDetailsModal.type !== "image" && messageDetailsModal.type !== "video")) {
    return null
  }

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

    if (scale > 1.4) return

    setScale(scale + SCALE_CONSTANT)
  }

  const onZoomOut = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()

    if (scale <= 0.5) return

    setScale(scale - SCALE_CONSTANT)
  }

  return (
    <>
      <Modal
        placementX="CENTER"
        placementY="MIDDLE"
        className="dsada"
        type="childModal"
        bgcolor={undefined}
        stopPropagation={false}
        onClick={onClick}
        onClose={unsetMessageDetailsModal}
        onContextMenu={onContextMenu}
        onClickAway={unsetMessageDetailsModal}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onAnticlockwise={Anticlockwise}
        onClockwise={Clockwise}
        overflow="unset"
      >
        {messageDetailsModal.type === "image" && (
          <Grid
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              transform: `rotate(${rotate}deg) scale(${scale})`,
            }}
          >
            <DecryptImage
              detailPath={cacheUrl}
              sx={{
                maxWidth: "80vw",
                maxHeight: "70vh",
                zIndex: 250,
              }}
            />
          </Grid>
        )}
        {messageDetailsModal.type === "video" && (
          <Grid
            sx={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              transform: `rotate(${rotate}deg) scale(${scale})`,
            }}
          >
            <Video
              controls={true}
              autoPlay={true}
              src={cacheUrl}
              sx={{
                maxWidth: "80vw",
                maxHeight: "80vh",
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
