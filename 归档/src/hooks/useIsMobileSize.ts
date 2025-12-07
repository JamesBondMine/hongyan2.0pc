import { throttle } from "lodash"
import { useState, useEffect } from "react"

// 小于或等于 620px 视为移动端
export const useIsMobileSize = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 620)

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 620)
    }
    const fn = throttle(handleResize, 300)
    window.addEventListener("resize", fn)

    // 在组件卸载时清除事件监听器
    return () => {
      window.removeEventListener("resize", fn)
    }
  }, [])

  return isMobile
}
