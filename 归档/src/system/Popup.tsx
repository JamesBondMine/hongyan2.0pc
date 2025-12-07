import { useClickAway } from "ahooks"
import React, { useMemo, useRef } from "react"

import { useStopPropagation } from "~/hooks"
import { normalizeLength } from "~/utils"

import { Box } from "./mui"

/**
 * 横向放置位置
 */
export type PopupPlacementX = "LEFT" | "CENTER" | "RIGHT"

/**
 * 纵向放置位置
 */
export type PopupPlacementY = "TOP" | "MIDDLE" | "BOTTOM"

/**
 * 锚定点
 */
export type PopupAnchor = {
  // 横向锚定点
  anchorX?: string | number
  // 纵向锚定点
  anchorY?: string | number

  placementX?: PopupPlacementX
  placementY?: PopupPlacementY
}

/**
 * 弹窗属性，可传入 Box 的属性
 */
export type PopupProps = PopupAnchor & {
  // 横向偏移
  offsetX?: string | number
  // 纵向偏移
  offsetY?: string | number
  // 横向放置位置
  placementX?: PopupPlacementX
  // 纵向放置位置
  placementY?: PopupPlacementY
  // 点击到外部的回调
  onClickAway?(e?: unknown): void
  // 弹窗内容节点
  children: React.ReactNode
  // 是否阻止冒泡
  stopPropagation?: boolean
  isInGroup?: boolean
} & React.ComponentProps<typeof Box>

/**
 * 系统弹窗组件
 *
 * @param props 弹窗属性
 * @returns 弹窗节点
 */
export const Popup: React.FC<PopupProps> = ({
  anchorX,
  anchorY,
  offsetX = 0,
  offsetY = 0,
  placementX = window.innerWidth / 2 < (anchorX || 0) ? "LEFT" : "RIGHT",
  placementY = window.innerHeight / 2 < (anchorY || 0) ? "TOP" : "BOTTOM",
  onClickAway = () => {},
  children,
  style: boxStyle,
  stopPropagation = true,
  isInGroup,
  ...boxProps
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null)

  const withstopPropagation = useStopPropagation()

  const onClick = stopPropagation ? withstopPropagation : () => {}

  useClickAway(onClickAway, wrapperRef, ["contextmenu", "click"])

  const left = `calc(${normalizeLength(anchorX, "50vw")} + ${normalizeLength(offsetX, "0px")})`
  const top = `calc(${normalizeLength(anchorY, "50vh")} + ${normalizeLength(offsetY, "0px")})`
  const transform = useMemo(() => {
    const tokens: string[] = []

    switch (placementX) {
      case "LEFT":
        tokens.push("translateX(-100%)")
        break
      case "CENTER":
        tokens.push("translateX(-50%)")
        break
      default:
      // ignore "RIGHT"
    }

    switch (placementY) {
      case "TOP":
        tokens.push("translateY(-100%)")
        break
      case "MIDDLE":
        tokens.push("translateY(-50%)")
        break
      default:
      // ignore "BOTTOM"
    }

    return tokens.length === 0 ? undefined : tokens.join(" ")
  }, [placementX, placementY])

  return (
    <Box
      onClick={onClick}
      ref={wrapperRef}
      position="fixed"
      overflow="hidden"
      zIndex={100}
      style={{ left, top, transform, ...boxStyle }}
      {...boxProps}
    >
      {children}
    </Box>
  )
}
