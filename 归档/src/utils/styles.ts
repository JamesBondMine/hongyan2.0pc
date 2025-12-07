// 临时允许引用 ahooks 提供的私有实用方法
// eslint-disable-next-line import/no-internal-modules
import { keyframes, styled } from "@mui/system"
import { BasicTarget, getTargetElement } from "ahooks/lib/utils/domTarget"

import type { EntityPopupProps, MessageDirectionType } from "~/entities"
import { Grid } from "~/system"

/**
 * 对样式的长度进行归一化处理
 *
 * @param length 样式的长度
 * @returns 归一化后的字符串
 */
export const normalizeLength = (length: string | number | undefined, defaultLength?: string) =>
  length === undefined ? defaultLength : typeof length === "string" ? length : `${length}px`

/**
 * 随时获取 DOM 节点的几何属性
 *
 * @param target 目标 DOM 节点
 * @param selector 子节点的选择器
 * @returns DOM 节点的几何属性，可能为 undefined
 */
export const getGeometry = (target: BasicTarget, selector?: string) => {
  const rawEl = getTargetElement(target)
  const el = selector ? rawEl?.querySelector(selector) : rawEl

  if (!el) {
    return
  }

  const { clientWidth: width, clientHeight: height } = el
  const { left, right, top, bottom } = el.getBoundingClientRect()
  const center = (left + right) / 2
  const middle = (top + bottom) / 2

  return {
    width,
    left,
    center,
    right,
    height,
    top,
    middle,
    bottom,
  }
}

export const getAspectRatio = (width?: number, height?: number) => {
  if (!width || !height) {
    return
  }

  const aspectRatio = width / height

  if (Number.isNaN(aspectRatio)) {
    return
  }

  return String(aspectRatio)
}

/**
 *  用于返回一个样式对象
 *
 * @param  dialog  对话框对象
 *
 * @returns 返回一个样式对象
 */
export const generateOverflow = (dialog: EntityPopupProps | undefined): React.CSSProperties => ({
  overflow: dialog ? "hidden" : "auto",
})

const fadeAnimation = keyframes`
  0% {
    opacity: 0;
  }
  100% {
    opacity: 1;
  }
`

export const FadingGrid = styled(Grid)(({ animate }: { animate: "true" | "false" }) => ({
  animation: animate === "true" ? `${fadeAnimation} .5s ease-in-out` : "", // 根据 animate prop 来决定是否添加动画
}))

const getMessageGridProps = (directionPrefix: string, typePrefix: string) => ({
  border: 0.5,
  lineHeight: "25px",
  borderColor: `${directionPrefix}${typePrefix}.border`,
  bgcolor: `${directionPrefix}${typePrefix}.background`,
  color: `${directionPrefix}${typePrefix}.foreground`,
})

export const chatMessageContentGridProps = (direction: MessageDirectionType) => {
  const directionPrefix = direction.toLocaleLowerCase()

  return getMessageGridProps(directionPrefix, "MessageContent")
}

export const voiceMessageFragmentGridProps = (direction: MessageDirectionType) => {
  const directionPrefix = direction.toLocaleLowerCase()

  return getMessageGridProps(directionPrefix, "VoiceMessageFragment")
}

export const loadingAnimation = keyframes`
  0% {
    opacity: 1;
  }
  50% {
    opacity: .5;
  }
  100% {
    opacity: .2;
  }
`

export const JumpingCircle = styled(Grid)(() => ({
  width: 8,
  height: 8,
  background: "#FFFFFF",
  borderRadius: "50%",
  animation: `${loadingAnimation} 2s infinite alternate`, // 根据 animate prop 来决定是否添加动画
}))

export function str2style(str: string) {
  return str.split(";").reduce((style, el) => {
    const [property, value] = el.split(":")

    if (property && value) {
      const formattedProperty = formatStringToCamelCase(property.trim())
      style[formattedProperty] = value.trim()
    }

    return style
  }, {} as Record<string, string>)

  function formatStringToCamelCase(str: string) {
    const splitted = str.split("-")

    if (splitted.length === 1) return splitted[0]

    return (
      splitted[0] +
      splitted
        .slice(1)
        .map((word) => word[0].toUpperCase() + word.slice(1))
        .join("")
    )
  }
}
