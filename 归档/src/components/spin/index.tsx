import { type FC, type CSSProperties, type ReactNode, useEffect, useState, useRef } from "react"

import { Box } from "~/system"
import "./style.css"

interface SpinProps {
  loading: boolean
  delay?: number
  className?: string
  contentClassName?: string
  contentStyle?: CSSProperties
  tip?: string
  style?: CSSProperties
  children?: ReactNode
}

export const Spin: FC<SpinProps> = ({
  children,
  className,
  tip,
  contentClassName,
  contentStyle,
  delay = 0,
  style,
  loading,
}) => {
  const [innerLoading, setInnerLoading] = useState(delay > 0 ? false : loading)
  const timer = useRef<number | null>(null)

  useEffect(() => {
    if (loading) {
      if (delay > 0) {
        timer.current = window.setTimeout(() => {
          setInnerLoading(true)
        }, delay)
      } else {
        setInnerLoading(true)
      }
    } else {
      timer.current && window.clearTimeout(timer.current)
      setInnerLoading(false)
    }
  }, [loading])

  return (
    <div className={`im-spin ${className || ""}`} style={style}>
      {innerLoading && (
        <>
          <Box className="im-spin-dot-wrap" color="primary.main">
            <div className="im-spin-dot-holder">
              <span className="im-spin-dot">
                <i className="im-spin-dot-item" />
                <i className="im-spin-dot-item" />
                <i className="im-spin-dot-item" />
                <i className="im-spin-dot-item" />
              </span>
            </div>
            {tip && <div className="im-spin-dot-text">{tip}</div>}
          </Box>
        </>
      )}
      {children && (
        <div className={`${innerLoading ? "im-spin-loading" : ""} ${contentClassName || ""}`} style={contentStyle}>
          {children}
        </div>
      )}
    </div>
  )
}
