import { useClickAway, useEventListener } from "ahooks"
import { throttle } from "lodash"
import type { FC, CSSProperties, ReactNode } from "react"
import { forwardRef, useRef, useState } from "react"

import { ReactComponent as CloseIcon } from "~/components/assets/icon-close1.svg"
import { PLATFORM_MOBILE_WIDTH } from "~/constant"
import { Box } from "~/system"

import { MobileActionTitle } from "../MobileActionTitle"

type ScreenSize = "small" | "medium" | "large"

export interface SideModalProps {
  className?: string
  title?: string
  width?: string | number
  maskClosable?: boolean
  closable?: boolean
  footer?: ReactNode
  header?: ReactNode
  children?: ReactNode
  closeIcon?: ReactNode
  titleContent?: ReactNode
  titleStyle?: CSSProperties
  style?: CSSProperties
  onClose?: () => void
  onBack?: () => void
}

export const getScreenSize = (sideWidth = 260) => {
  const width = document.body.clientWidth
  const defaultWidth = 64 + 250 + sideWidth + 310

  if (PLATFORM_MOBILE_WIDTH > width) {
    return "small"
  } else if (width <= defaultWidth) {
    return "medium"
  } else {
    return "large"
  }
}

const SideModal = forwardRef<HTMLDivElement, SideModalProps>(
  (
    {
      width = 260,
      maskClosable = true,
      closable = true,
      closeIcon,
      className,
      title,
      footer,
      header,
      children,
      titleContent,
      titleStyle,
      style,
      onClose,
      onBack,
    },
    elementRef,
  ) => {
    const [screenSize, setScreenSize] = useState<ScreenSize>(getScreenSize(width as number))
    const sideModalRef = useRef<HTMLDivElement>(null)

    const currentRef = elementRef || sideModalRef
    const isPlatformMobile = screenSize === "small"
    const isPlatformMd = screenSize === "medium"

    useEventListener(
      "resize",
      throttle(() => {
        setScreenSize(getScreenSize(width as number))
      }, 150),
      { target: window },
    )

    useClickAway(() => {
      if (!isPlatformMobile && maskClosable) {
        onClose?.()
      }
      // @ts-ignore
    }, currentRef)

    const mobileStyle: CSSProperties = {
      width: isPlatformMd ? width : "100%",
      position: "fixed",
      top: 44,
      left: isPlatformMobile ? 0 : "initial",
      right: 0,
      bottom: 0,
      zIndex: 100,
    }

    const normalStyle: CSSProperties = {
      width,
      minWidth: width,
      height: "100%",
    }

    return (
      <Box
        className={className}
        ref={currentRef}
        sx={{
          backgroundColor: "common.background",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          ...(isPlatformMobile || isPlatformMd ? mobileStyle : normalStyle),
          ...style,
        }}
      >
        {header === undefined ? (
          <MobileActionTitle isShowBack={isPlatformMobile} onBack={onBack || onClose} title={title} style={titleStyle}>
            {titleContent}
            {closable && !isPlatformMobile && (
              <Box px={10} sx={{ cursor: "pointer" }} onClick={onClose}>
                {closeIcon || <CloseIcon />}
              </Box>
            )}
          </MobileActionTitle>
        ) : (
          header
        )}
        <Box flex={1} sx={{ overflowY: "auto" }}>
          {children}
        </Box>
        {footer}
      </Box>
    )
  },
)
export default SideModal
