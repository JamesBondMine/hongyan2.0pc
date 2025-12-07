import { type FC, type CSSProperties, type ComponentProps, useState, useEffect } from "react"

import imgLoadErrorUrl from "./assets/img-load-error.svg"

export interface ImageProps extends ComponentProps<"img"> {
  src: string
  onError?: (e: any) => void
  errorImageUrl?: string
  sx?: CSSProperties
}

export const Image: FC<ImageProps> = ({ src, errorImageUrl, sx, style, onError, alt, ...props }) => {
  const [url, setUrl] = useState(src)

  useEffect(() => {
    setUrl(src)
  }, [src])

  const onImageError = (e: any) => {
    setUrl(errorImageUrl || imgLoadErrorUrl)
    onError?.(e)
  }

  return <img src={url} onError={onImageError} alt={alt} style={{ ...sx, ...style }} {...props} />
}
