import { formatInTimeZone } from "date-fns-tz"
import { Ref, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react"

export type DurationDisplayRef = { start: () => void; stop: () => void; toggle: () => void; running: boolean }

export const useDurationDisplay = (ref: Ref<DurationDisplayRef>) => {
  const [running, setRunning] = useState(false)

  const interval = useRef<number>()

  useImperativeHandle(ref, () => ({
    start: () => {
      setRunning(true)
    },
    stop: () => {
      setRunning(false)
    },
    toggle: () => {
      setRunning((running) => !running)
    },
    running,
  }))

  const [duration, setDuration] = useState(0)

  useEffect(() => {
    if (running) {
      interval.current = window.setInterval(() => setDuration(duration + 1000), 1000)
    }

    return () => window.clearInterval(interval.current)
  }, [duration, running])

  const durationDisplay = useMemo(() => formatInTimeZone(duration, "UTC", "HH:mm:ss"), [duration])

  return durationDisplay
}
