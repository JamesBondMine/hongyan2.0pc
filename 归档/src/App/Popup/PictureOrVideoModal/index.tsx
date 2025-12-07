import React, { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { SimpleMenu } from "~/components"
import { useFlashToast, useMediaMessageInfo } from "~/hooks"
import { Grid, Image, PopupAnchor, Video } from "~/system"
import { makeFileUrl } from "~/utils"
import { downloadFile } from "~/utils/downloadFile"

import { ReactComponent as AnticlockwiseIcon } from "../assets/AnticlockwiseIcon.svg"
import { ReactComponent as ClockwiseIcon } from "../assets/clockwiseIcon.svg"
import { ReactComponent as ZoomInIcon } from "../assets/zoomInIcon.svg"
import { ReactComponent as ZoomOutIcon } from "../assets/zoomOutIcon.svg"

export const PictureOrVideoModal: React.FC = () => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const [defaultRotate, setDefaultRotate] = useState(0)
  const [defaultZoom, setDefaultZoom] = useState(1)
  const { generateMediaMessageInfo } = useMediaMessageInfo()

  const queryURLParams = (url: string) => {
    const paramArr = url.slice(url.indexOf("?") + 1).split("&")
    const params: any = {}
    paramArr.map((param) => {
      const [key, val] = param.split("=")
      params[key] = decodeURIComponent(val)
    })

    return params
  }

  const message = queryURLParams(window.location.href)
  // 保存本地
  const onDownLoad = useCallback(() => {
    if (message.type !== "IMAGE" && message.type !== "VIDEO") {
      return
    }

    flashToast(t("下载中，请稍后"))
    downloadFile(message.imgUrl)
  }, [message.imgUrl])

  const onContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    e.preventDefault()
    const { clientX, clientY } = e
    setContextMenuAnchor({ anchorX: clientX, anchorY: clientY })
  }, [])

  const detailPath = message.imgUrl

  const Clockwise = () => {
    setDefaultRotate(defaultRotate + 90)
  }

  const Anticlockwise = () => {
    setDefaultRotate(defaultRotate - 90)
  }
  const zoomIn = () => {
    setDefaultZoom(defaultZoom + 0.5)
  }
  const zoomOut = () => {
    if (defaultZoom <= 0.5) return

    setDefaultZoom(defaultZoom - 0.5)
  }
  const PADDING_OF_CONTAINER = 128
  const { formatWidth, formatHeight } = generateMediaMessageInfo(
    message,
    document.body.offsetHeight - PADDING_OF_CONTAINER,
  )

  // 保证视频消息首页图片的宽高比例
  const extraProps =
    message.type === "VIDEO"
      ? {
          height: formatHeight - 0,
          width: formatWidth - 0,
        }
      : {}

  useEffect(() => {
    setDefaultRotate(0)
  }, [])

  return (
    <>
      <Grid
        sx={{ display: "flex", justifyContent: "center", width: "100%", position: "fixed", top: "0", zIndex: "300" }}
        bgcolor="#d1d1d1"
      >
        <Grid sx={{ margin: "10px" }}>
          <AnticlockwiseIcon onClick={Anticlockwise} />
        </Grid>
        <Grid sx={{ margin: "10px" }}>
          <ClockwiseIcon onClick={Clockwise} />
        </Grid>
        {message.type === "IMAGE" && (
          <>
            <Grid sx={{ margin: "10px" }}>
              <ZoomInIcon onClick={zoomIn} />
            </Grid>
            <Grid sx={{ margin: "10px" }}>
              <ZoomOutIcon onClick={zoomOut} />
            </Grid>
          </>
        )}
      </Grid>
      <Grid sx={{ display: "flex", justifyContent: "center" }}>
        {message.type === "IMAGE" && (
          <Image
            src={makeFileUrl(detailPath)}
            sx={{
              width: "100%",
              height: "100vh",
              zIndex: 250,
              transform: `rotate(${defaultRotate}deg) scale(${defaultZoom})`,
            }}
          />
        )}
        {message.type === "VIDEO" && (
          <Video
            controls={true}
            autoPlay={true}
            src={makeFileUrl(detailPath)}
            sx={{ width: "calc(100% - 260px)", height: "calc(100% - 160px)", transform: `rotate(${defaultRotate}deg)` }}
          />
        )}
      </Grid>

      {/* <TransformWrapper initialScale={1} initialPositionX={0} initialPositionY={0}>
        {({ zoomIn, zoomOut, resetTransform, ...rest }) => (
          <React.Fragment>
            <Grid sx={{ display: "flex", justifyContent: "center" }}>
              <Grid sx={{ padding: "10px" }}>
                <AnticlockwiseIcon onClick={Anticlockwise} />
              </Grid>
              <Grid sx={{ padding: "10px" }}>
                <ClockwiseIcon onClick={Clockwise} />
              </Grid>
              {message.type === "IMAGE" && (
                <>
                  <Grid sx={{ padding: "10px" }}>
                    <ZoomInIcon onClick={() => zoomIn()} />
                  </Grid>
                  <Grid sx={{ padding: "10px" }}>
                    <ZoomOutIcon onClick={() => zoomOut()} />
                  </Grid>
                </>
              )}
            </Grid>
            <TransformComponent>
              {message.type === "IMAGE" && (
                <Image
                  src={fileUrl(detailPath)}
                  sx={{zIndex: 250, transform: `rotate(${defaultRotate}deg)` }}
                  {...extraProps}
                />
              )}
              {message.type === "VIDEO" && (
                <Video
                  controls={true}
                  autoPlay={true}
                  src={fileUrl(detailPath)}
                  sx={{ maxWidth: "100%", maxHeight: "100%", transform: `rotate(${defaultRotate}deg)` }}
                  {...extraProps}
                />
              )}
            </TransformComponent>
          </React.Fragment>
        )}
      </TransformWrapper> */}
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
