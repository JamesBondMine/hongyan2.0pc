import React, { useEffect, useState } from "react"

import { Image as ImageElement } from "~/components/Image"
import { getCacheImgByUrl } from "~/utils/fileCache"

import defaultBgImg from "./assets/default-bg-img.png"

export type sxTypes = {
  [key: string]: string | number
}
export type DecryptImageProps = {
  detailPath: string
  sx?: sxTypes
  onLoad?: () => void
  onError?: (imgUrl: string) => void
  isZoom?: boolean // true 放大
}

// 解密图片节点
export const DecryptImage: React.FC<DecryptImageProps> = ({ detailPath, onLoad, onError, sx, isZoom }) => {
  // const [decryptImage, setDecryptImage] = useState<ImgInfoDataType>({ url: "", width: 0, height: 0 })
  const [imgUrl, setImgUrl] = useState("")

  useEffect(() => {
    async function renderImg(url: string) {
      const imgUrl = await getCacheImgByUrl(url)

      if (imgUrl) {
        setImgUrl(imgUrl)
      }
    }

    renderImg(detailPath)
  }, [detailPath])

  return imgUrl ? (
    <ImageElement
      src={imgUrl}
      onLoad={onLoad}
      onError={() => onError?.(imgUrl)}
      style={{
        width: "auto",
        height: "auto",
        objectFit: "contain",
        ...sx,
      }}
    />
  ) : (
    <ImageElement
      src={defaultBgImg}
      onLoad={onLoad}
      style={{
        width: isZoom ? "auto" : "50px",
        height: isZoom ? "auto" : "60px",
        ...sx,
      }}
    />
  )
}
