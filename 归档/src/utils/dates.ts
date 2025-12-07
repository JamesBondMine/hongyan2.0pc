import { differenceInDays, format, isSameDay, isThisYear, isToday } from "date-fns"
import { padStart, parseInt } from "lodash"

/**
 * 格式化会话时间
 *
 * @param timestamp 时间戳
 * @returns 会话时间
 */
export const formatConversationDate = (timestamp: number): string => {
  const currentTimestamp = new Date().getTime()
  const daysDifference = differenceInDays(currentTimestamp, timestamp)

  if (!timestamp) return ""

  if (isToday(timestamp)) {
    return format(timestamp, "HH:mm")
  }

  if (!isToday(timestamp) && daysDifference <= 365) {
    return format(timestamp, "MM/dd")
  }

  return format(timestamp, "yyyy/MM/dd")
}

/**
 * 格式化消息时间
 *
 * @param timestamp 时间戳
 * @returns 消息时间
 */
export const formatMessageDate = (timestamp: number): string => {
  if (!timestamp) return ""

  if (isToday(timestamp)) {
    return format(timestamp, "HH:mm")
  }

  if (isThisYear(timestamp)) {
    return format(timestamp, "MM/dd HH:mm")
  }

  return format(timestamp, "yyyy/MM/dd HH:mm")
}

// s -> HH:mm:ss
export const formatGeneralTimeDuration = (seconds: number) => {
  const SecondsForOneMinute = 60
  const SecondsForOneHour = Math.pow(SecondsForOneMinute, 2)
  const hours = parseInt(`${seconds / SecondsForOneHour}`)
  const minutes = parseInt(`${(seconds - hours * SecondsForOneHour) / SecondsForOneMinute}`)
  const s = `${seconds - hours * SecondsForOneHour - minutes * SecondsForOneMinute}`
  let tempStr = ""
  tempStr += hours ? `${hours}:` : ""
  tempStr += minutes ? `${minutes}:` : "00:"
  tempStr += padStart(s, 2, "0")

  return tempStr
}

/**
 * 格式化日期时间
 *
 * @param timestamp 时间戳
 * @returns 消息时间
 */
export const formatSystemNotificationDate = (timestamp: number, formatted = "yyyy/MM/dd"): string =>
  format(timestamp, formatted)

/**
 * 每条消息后的格式化日期
 * @param timestamp 时间戳
 * @returns 消息时间 {01:20}或{2022-09-10 12:21}
 */
export const formatMessageInfoDate = (timestamp: number) => {
  if (!timestamp) return ""

  return isThisYear(timestamp) ? format(timestamp, "HH:mm") : format(timestamp, "yyyy-MM-dd HH:mm")
}

/**
 * 消息列表中的
 * @param timestamp
 * @returns 字符串日期 {10-21} 或 {2022-10-21}
 */
export const formatInlineDate = (timestamp: number) => {
  if (!timestamp) return ""

  return isThisYear(timestamp) ? format(timestamp, "MM-dd") : format(timestamp, "yyyy-MM-dd")
}

/**
 * 判断两个日期是否在同一天
 * @param firstTimestamp 第一个时间戳
 * @param lastTimestamp 第二个时间戳
 * @returns
 */

export const isOnSameDay = (firstTimestamp: number, lastTimestamp: number) => isSameDay(firstTimestamp, lastTimestamp)
