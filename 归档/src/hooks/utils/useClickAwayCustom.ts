import { useCallback, useEffect } from "react"

/**
 * 点击元素之外
 * @param target 目标元素
 * @param cb 点击元素之后触发的回调
 */
export const useClickAwayCustom = (target: React.RefObject<Element>, cb: () => void) => {
  const onClickAway = useCallback(
    (e: MouseEvent) => {
      if (!target.current) {
        return
      }

      const path = e.composedPath()

      if (!path.includes(target.current)) {
        cb()
      }
    },
    [cb, target],
  )

  useEffect(() => {
    document.addEventListener("click", onClickAway, true)

    return () => {
      document.removeEventListener("click", onClickAway)
    }
  }, [onClickAway])
}
