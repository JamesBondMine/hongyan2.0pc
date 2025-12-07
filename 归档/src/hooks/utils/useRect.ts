import { RefObject, useLayoutEffect, useState } from "react"

export const useRect = (ref: RefObject<HTMLElement>) => {
  const [rect, setRect] = useState<
    | {
        bottom: number
        height: number
        left: number
        right: number
        top: number
        width: number
      }
    | Record<string, never>
  >({})

  useLayoutEffect(() => {
    const handleResize = () =>
      setRect(
        ref.current
          ? ref.current.getBoundingClientRect()
          : {
              bottom: 0,
              height: 0,
              left: 0,
              right: 0,
              top: 0,
              width: 0,
            },
      )
    handleResize()

    window.addEventListener("resize", handleResize)

    return () => {
      window.removeEventListener("resize", handleResize)
    }
  }, [ref.current])

  return rect
}
