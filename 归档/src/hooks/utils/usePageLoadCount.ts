import { useEffect, useRef } from "react"

/**
 * 自定义 Hook：获取页面加载次数
 * @returns {number} 页面加载次数
 */
export const usePageLoadCount = () => {
  const loadCountRef = useRef(0)

  useEffect(() => {
    loadCountRef.current += 1
  }, [])

  return loadCountRef.current
}
