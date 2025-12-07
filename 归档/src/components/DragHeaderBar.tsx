import { useMount, useUnmount } from "ahooks"
import type { FC, CSSProperties, ReactNode } from "react"
import { useRef } from "react"

import { Box } from "~/system"

interface DragHeaderBarProps {
  style?: CSSProperties
  children?: ReactNode
  onClick?: () => void
}

const isMac = navigator.userAgent.indexOf("Mac") > -1
const macDragStyle = {
  "-webkit-app-region": "drag",
}

const DragHeaderBar: FC<DragHeaderBarProps> = ({ style, children, onClick }) => {
  const isDrag = useRef(false)
  const dragRef = useRef<HTMLDivElement>()

  // TODO 带后续处理windows下拖动窗口变大问题
  // useMount(() => {
  //   if (dragRef.current && !isMac) {
  //     document.addEventListener("mousedown", mousedown)
  //     document.addEventListener("mouseup", mouseup)
  //     document.addEventListener("mousemove", mousemove)
  //   }
  // })
  //
  // useUnmount(() => {
  //   if (dragRef.current && !isMac) {
  //     dragRef.current.removeEventListener("mousedown", mousedown)
  //     dragRef.current.removeEventListener("mouseup", mouseup)
  //     dragRef.current.removeEventListener("mousemove", mousemove)
  //   }
  // })

  const mousedown = (e: MouseEvent) => {
    if (e.target === dragRef.current) {
      isDrag.current = true
    }
  }

  const mouseup = () => {
    isDrag.current = false
  }

  const mousemove = (event: MouseEvent) => {
    if (isDrag.current) {
      const { movementY, movementX } = event

      if (window.__ELECTRON_CONTEXT_BRIDGE__) {
        window.__ELECTRON_CONTEXT_BRIDGE__.moveWindow({ movementY, movementX })
      }
    }
  }

  return (
    <Box
      ref={dragRef}
      sx={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 20,
        // ...(isMac ? macDragStyle : {}),
        "-webkit-app-region": "drag",
        ...style,
      }}
      onClick={onClick}
    >
      {children}
    </Box>
  )
}

export default DragHeaderBar
