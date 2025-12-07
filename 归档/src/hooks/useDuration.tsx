import { useInterval } from "ahooks"
import { formatInTimeZone } from "date-fns-tz"
import { useMemo, useState } from "react"

export const useDuration = () => {
  const [duration, setDuration] = useState(0)
  useInterval(() => {
    setDuration(duration + 1000)
  }, 1000)

  const formatDuration = useMemo(() => formatInTimeZone(duration, "UTC", "HH:mm:ss"), [duration])

  return { formatDuration }
}
