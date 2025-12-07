import { throttle } from "lodash"
import { ReactNode, memo, useCallback, useEffect, useRef, useState } from "react"

export function getElOffsetSize(el: HTMLElement) {
  return { width: el.offsetWidth, height: el.offsetHeight }
}

interface AutoSizerProps {
  children: (size: { width: number; height: number }) => ReactNode
}

const AutoSizer = memo(({ children }: AutoSizerProps) => {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  const updateSize = useCallback(() => {
    if (!ref.current) return

    const nextSize = getElOffsetSize(ref.current)

    if (size.height !== nextSize.height) {
      setSize(nextSize)
    }
  }, [size])

  useEffect(() => {
    updateSize()
    const throttledUpdateSize = throttle(updateSize, 600)

    window.addEventListener("resize", throttledUpdateSize)

    return () => {
      window.removeEventListener("resize", throttledUpdateSize)
    }
  }, [updateSize])

  return (
    <div ref={ref} style={{ width: "100%", height: "100%" }}>
      {size.height > 0 && children(size)}
    </div>
  )
})

export default AutoSizer
