import { useCallback, useEffect, useRef } from "react"

/**
 * `useRenderCount`是一个自定义Hook，用于追踪组件的渲染次数。
 * 它提供了一个函数，该函数可以在组件内部调用，以在控制台中打印组件的名称和其渲染次数。
 *
 * @returns {function(string): void} 一个接受组件名称作为参数的函数，此函数在调用时会在控制台中打印该组件的渲染次数。
 */
export const useRenderCount = () => {
  const renderCountRef = useRef(0)

  useEffect(() => {
    renderCountRef.current += 1
  })

  // 使用 useCallback 返回一个 memoized 回调函数，该函数接受组件的名称，并打印其渲染次数
  return useCallback(
    (name: string) => {
      const count = renderCountRef.current

      console.warn(`${name} 渲染次数: `, count)
    },
    [renderCountRef],
  )
}
