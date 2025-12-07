import { useEffect, useState } from "react"

/**
 * 获取当前的时间
 *
 * @returns 当前时间
 */
export const useDate = () => {
  const [date, setDate] = useState<Date>(new Date())

  useEffect(() => {
    const handle = setInterval(() => setDate(new Date()), 1000)

    return () => {
      clearTimeout(handle)
    }
  }, [])

  return date
}
