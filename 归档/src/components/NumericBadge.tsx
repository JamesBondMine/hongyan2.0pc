import { useMemo } from "react"

import { Badge } from "./Badge"

/**
 * 数字气泡属性，可传入 Badge 的属性
 */
export type NumericBadgeProps = {
  // 标签所显示的数字
  number: number
  // 标签所参照的节点
  children?: React.ReactNode
  doNotDisturbed?: boolean
} & React.ComponentProps<typeof Badge>

/**
 * 数字气泡
 * 对于 <=0 的数字不显示、对于 1-99 显示对应的数字、对于 >=100 的数字显示 "99+"
 *
 * @param props 数字气泡属性
 * @returns 数字气泡节点
 */
export const NumericBadge: React.FC<NumericBadgeProps> = ({ number, children, doNotDisturbed, ...badgeProps }) => {
  // 根据数字缓存对应的气泡标签
  const label = useMemo(() => {
    if (!number || number <= 0) {
      return
    }

    if (number > 99) {
      return "99+"
    }

    return String(number)
  }, [number])

  return (
    <Badge className="zero-numeric-badge" badgeNode={label} doNotDisturbed={doNotDisturbed} zIndex={1} {...badgeProps}>
      {children}
    </Badge>
  )
}
