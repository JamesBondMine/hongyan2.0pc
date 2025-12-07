import { useEffect, useMemo, useState } from "react"

import { ReactComponent as PlayImage } from "~/App/View/ChatViewContent/assets/image-play.svg"
import uploadingImage from "~/components/assets/image-uploading.gif"
import imgLoadErrorUrl from "~/components/assets/img-load-error.svg"
import { Image } from "~/components/Image"
import { Message } from "~/entities"
import { useIsFileMessageUploading } from "~/hooks"
import { Grid } from "~/system"
import { makeAspectRatioLayout } from "~/utils"
import { getCacheImgByUrl } from "~/utils/fileCache"

/**
 * 对图片进行解密 props
 */
export type ImgVideoMessageFragmentProps = {
  key?: string
  message: Message
  displayPath: string | undefined
  extraProps: any
  onImageError?: (imgUrl: string) => void
}
export type ImgInfoDataType = {
  url: string
  width: number
  height: number
}
/**
 * @param 对图片进行解密
 * @returns
 */
export const ImgVideoMessageFragment: React.FC<ImgVideoMessageFragmentProps> = ({
  displayPath,
  message,
  extraProps,
  onImageError,
}) => {
  const isFileMessageUploading = useIsFileMessageUploading()
  const [imageLoading, setImageLoading] = useState(true)
  // const [decryptImage, setDecryptImage] = useState<ImgInfoDataType>({ url: "", width: 0, height: 0 })
  const [imgUrl, setImgUrl] = useState("")
  const [imgReload, setImgReload] = useState(false)

  const computedImgLayout = useMemo(() => {
    if (message.type !== "IMAGE") {
      return
    }

    return makeAspectRatioLayout(message.body.width, message.body.height)
  }, [message])

  /** 是否在上传中.. */
  const uploading = useMemo(() => {
    return isFileMessageUploading(message.id) || message.messageFailed === "SENDING"
  }, [message])

  // 图片加载失败
  const handleImageError = async () => {
    if (displayPath && imgUrl.startsWith("blob:") && !imgReload) {
      const localPath = await getCacheImgByUrl(displayPath)
      setImgReload(true)

      if (localPath) {
        setImgUrl(localPath)

        return
      }
    }

    setImageLoading(false)
    onImageError?.(imgUrl)
  }

  // 生成图片地址
  async function renderImg(url?: string) {
    // const imageData = await getCacheImgInfoByUrl(url)
    if (!url) {
      setImgUrl(imgLoadErrorUrl)

      return
    }

    const imgUrl = await getCacheImgByUrl(url)

    if (imgUrl) {
      setImgUrl(imgUrl)
    }
  }

  useEffect(() => {
    renderImg(displayPath)
  }, [displayPath])

  const layout: Array<any> = []

  if (imgUrl) {
    layout.push(
      <Image
        key="img"
        src={imgUrl}
        style={{
          maxWidth: "100%",
          maxHeight: "100%",
          width: `${computedImgLayout?.width}px`,
          height: `${computedImgLayout?.height}px`,
          minHeight: `100px`,
          ...extraProps,
        }}
        onLoad={() => setImageLoading(false)}
        onError={handleImageError}
        data-x={JSON.stringify({ message })}
      />,
    )
  }

  // ? 视频播放按钮显示条件
  if (message.type === "VIDEO" && !imageLoading && !uploading) {
    layout.push(
      <Grid key="play" container={true} alignItems="center" justifyContent="center" position="absolute">
        <PlayImage />
      </Grid>,
    )
  }

  // ? loading图标显示条件
  if (uploading || imageLoading) {
    layout.push(
      <Grid key="loading" container={true} alignItems="center" justifyContent="center" position="absolute">
        <Image src={uploadingImage} width={32} height={32} />
      </Grid>,
    )
  }

  return <>{layout}</>
}
