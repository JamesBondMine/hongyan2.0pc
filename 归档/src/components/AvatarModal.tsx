import React, { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { ContextMenu, ContextMenuItem, Modal } from "~/components"
import { DecryptImage } from "~/components/DecryptImage"
import { User } from "~/entities/user"
import { useFlashToast } from "~/hooks"
import { Grid, PopupAnchor } from "~/system"
import { canvasImageCopy } from "~/utils"
import { downloadFile } from "~/utils/downloadFile"
import { getCacheImgByUrl } from "~/utils/fileCache"

/**
 * 个人头像图片modal
 */

const SCALE_CONSTANT = 0.2
const ROTATE_CONSTANT = 90

export const AvatarModal: React.FC<{ user: User; onCloseModal: () => void }> = ({ user, onCloseModal }) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const [rotate, setRotate] = useState(0)
  const [scale, setScale] = useState(1)

  const [fileUrl, setFileUrl] = useState("")

  useEffect(() => {
    const loadFileCacheUrl = async () => {
      const url = await getCacheImgByUrl(user.avatar)

      if (url) setFileUrl(url)
    }

    loadFileCacheUrl()
  }, [user.avatar])

  // 保存本地
  const onDownLoad = useCallback(async () => {
    if (!fileUrl) return

    flashToast(t("下载中，请稍后"))
    downloadFile(fileUrl)
  }, [fileUrl])

  // 复制
  const onCopy = useCallback(() => {
    if (!fileUrl) return

    try {
      canvasImageCopy(fileUrl)
    } catch (e) {
      console.log(e)
    }
  }, [fileUrl])

  const onContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    e.preventDefault()
    const { clientX, clientY } = e
    setContextMenuAnchor({ anchorX: clientX, anchorY: clientY })
  }, [])

  const onClick = useCallback(() => {
    setContextMenuAnchor(undefined)
  }, [])

  if (!fileUrl) return null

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
        bgcolor={undefined}
        stopPropagation={false}
        onClick={onClick}
        onClose={onCloseModal}
        onContextMenu={onContextMenu}
        onClickAway={onCloseModal}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onAnticlockwise={Anticlockwise}
        onClockwise={Clockwise}
        overflow="unset"
      >
        <Grid
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            transform: `rotate(${rotate}deg) scale(${scale})`,
          }}
        >
          <DecryptImage
            detailPath={fileUrl}
            isZoom={true}
            sx={{
              maxWidth: "80vw",
              maxHeight: "70vh",
              zIndex: 250,
            }}
          />
        </Grid>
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
