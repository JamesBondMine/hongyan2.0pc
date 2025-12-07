import { useEffect, useRef, useState } from "react"

type UseCountDownReturn = [number, boolean, () => void, () => void, () => void]

const useInterval = (callback: () => void, delay: number | null) => {
  const savedCallback = useRef<() => void>(() => {})

  const setIntervalHandle = useRef<number>()

  useEffect(() => {
    savedCallback.current = callback
  }, [callback])

  useEffect(() => {
    const tick = () => {
      savedCallback.current()
    }

    if (delay !== null) {
      setIntervalHandle.current = window.setInterval(tick, delay)

      return () => window.clearInterval(setIntervalHandle.current)
    }
  }, [delay])
}

/**
 * 倒计时 Hook
 * @param initialSeconds 初始秒数
 * @returns [seconds, isStarted, start, stop, reset] 数组
 */
export const useCountDown = (initialSeconds: number): UseCountDownReturn => {
  const [seconds, setSeconds] = useState(initialSeconds)
  const [isRunning, setIsRunning] = useState(false)
  const [isStarted, setIsStarted] = useState(false)

  // 开始倒计时
  const start = () => {
    setIsRunning(true)
    setIsStarted(true)
  }

  // 停止倒计时
  const stop = () => {
    setIsRunning(false)
  }

  // 重置倒计时
  const reset = () => {
    setIsRunning(false)
    setIsStarted(false)
    setSeconds(initialSeconds)
  }

  useInterval(
    () => {
      if (isRunning && seconds > 0) {
        setSeconds((s) => s - 1)
      } else if (seconds === 0) {
        setIsStarted(false)
      }
    },
    isRunning ? 1000 : null,
  )

  useEffect(() => {
    const cleanup = () => {
      setIsRunning(false)
    }

    return cleanup
  }, [])

  return [seconds, isStarted, start, stop, reset]
}
