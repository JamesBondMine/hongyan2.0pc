import { RefObject, useEffect, useRef } from "react"

/**
 * 自定义滚动监听钩子。
 * @param {Function} callback - 滚动事件回调函数。
 */
export const useScrollListener = (callback: (element: HTMLElement) => void): RefObject<HTMLDivElement> => {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const containerElement = containerRef.current

    if (!containerElement) return

    const handleScroll = () => {
      callback(containerElement)
    }

    containerElement.addEventListener("scroll", handleScroll)

    return () => {
      containerElement.removeEventListener("scroll", handleScroll)
    }
  }, [callback])

  return containerRef
}
