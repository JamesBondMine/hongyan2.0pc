import isNumber from "lodash/isNumber"
import type { CSSProperties } from "react"
import { forwardRef, useMemo } from "react"
import "./style.css"

interface SvgIconProps {
  type: string
  spin?: boolean
  size?: number
  color?: string
  rotate?: number
  className?: string
  defaultClassName?: string
  style?: CSSProperties
  onClick?: () => void
}

export const SvgIcon = forwardRef<HTMLElement, SvgIconProps>(
  ({ rotate = 0, size, spin, color, className, defaultClassName, type, style, onClick }, ref) => {
    const currentStyle: any = useMemo(() => {
      const styles: any = {}

      if (size) {
        styles["fontSize"] = `${size}px`
      }

      if (color) {
        styles["color"] = color
      }

      if (isNumber(rotate) && Math.abs(rotate) > 0) {
        styles["transform"] = `rotate(${rotate}deg)`
      }

      return styles
    }, [rotate, size, color])

    return (
      <span
        ref={ref}
        className={`svg-icon ${spin ? "svg-icon__spin" : ""} ${defaultClassName || ""} ${className || ""}`}
        style={{ ...currentStyle, ...style }}
        onClick={onClick}
      >
        <svg aria-hidden="true" fill="currentColor" preserveAspectRatio="none">
          <use xlinkHref={`#${type}`} />
        </svg>
      </span>
    )
  },
)

export default SvgIcon
