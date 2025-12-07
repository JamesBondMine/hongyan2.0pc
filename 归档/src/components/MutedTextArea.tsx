import { useInterval, useUnmount } from "ahooks"
import { intervalToDuration } from "date-fns"
import React from "react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { GroupMuted } from "~/entities"
import { useFetchGroup } from "~/hooks"
import { TranslationKey } from "~/i18n"
import { session } from "~/session"
import { groupModule, updateGroup, updateMembers } from "~/StateManager"
import { Grid } from "~/system"
import { EntityId } from "~/utils"

/**
 * 时间单位
 */
enum TimeUnit {
  Days = "天",
  Hours = "小时",
  Minutes = "分钟",
  Seconds = "秒",
}

/**
 * 映射禁言时间和相应的文本内容
 */
const contentMap: Record<number, TranslationKey> = {
  [-2]: "全员禁言输入框文本", // 禁言时间为-2时的文本
  [-1]: "永久禁言输入框文本", // 永久禁言输入框文本，禁言时间为-1时的文本
}

/**
 * 定时器触发间隔（毫秒）
 */
const INTERVAL_MS = 1000 // 定时器每秒触发一次

/**
 * 格式化时间单位
 *
 * @param unit - 时间单位
 * @param n - 数值
 * @returns 格式化后的时间单位字符串
 */
const formatTimeUnit = (unit: TimeUnit, n = 0) => `时间${unit}格式化_${n === 1 ? "单数" : "复数"}`

/**
 * 更新禁言时间
 *
 * @param mutedTime - 禁言时间
 * @param currentTime - 当前时间
 * @param groupId - 群组 ID
 * @param fetchGroup - 获取群组信息的函数
 */
const updateMutedTime = (
  mutedTime: number,
  currentTime: number,
  groupId: EntityId,
  fetchGroup: (groupId: EntityId) => void,
) => {
  if (
    ![GroupMuted.MUTE_ALL_MEMBERS, GroupMuted.PERMANENT_MUTE].includes(mutedTime) &&
    mutedTime - currentTime <= 0 &&
    groupId
  ) {
    groupModule.dispatch(updateGroup(groupId, { remainingTime: 0 }))

    groupModule.dispatch(
      updateMembers(groupId, {
        memberIds: session.userId,
        properties: { muted: false, duration: 0 },
      }),
    )

    fetchGroup(groupId)
  }
}

/**
 * 禁言输入框属性
 */
export type MutedTextAreaProps = {
  mutedTime: number
  groupId: EntityId
} & React.ComponentProps<typeof Grid>

/**
 * 禁言输入框
 *
 * @param props - 禁言输入框属性
 * @returns 禁言输入框节点
 */
export const MutedTextArea: React.FC<MutedTextAreaProps> = React.memo(({ mutedTime, groupId, ...gridProps }) => {
  const { t } = useTranslation()

  // 禁言过期时重载群组信息
  const fetchGroup = useFetchGroup()

  // 定时器触发当前时间状态更新、和在过期时每秒触发禁言过期回调
  const [now, setNow] = useState(new Date().getTime())

  const clearInterval = useInterval(() => {
    const currentTime = new Date().getTime()
    setNow(currentTime)

    updateMutedTime(mutedTime, currentTime, groupId, fetchGroup)
  }, INTERVAL_MS)

  const [content, setContent] = useState<string>()

  useEffect(() => {
    if (mutedTime >= 0) {
      const { days, hours, minutes, seconds } = intervalToDuration({ start: now, end: mutedTime })

      const durations: [number | undefined, TimeUnit][] = [
        [days, TimeUnit.Days],
        [hours, TimeUnit.Hours],
        [minutes, TimeUnit.Minutes],
        [seconds, TimeUnit.Seconds],
      ]

      const duration = durations
        .map(([n, unit]) => t(formatTimeUnit(unit, n), { n: `0${n}`.slice(-2), defaultValue: "" }))
        .join(" ")

      setContent(t("定时禁言输入框文本", { duration }))

      return
    }

    setContent(t(contentMap[mutedTime]))
  }, [t, mutedTime, now, clearInterval])

  return (
    <Grid
      container
      alignItems="center"
      justifyContent="center"
      color="text.foreground"
      bgcolor="disabled.background"
      typography="sendMessageTextArea"
      p={14}
      border={1}
      borderColor="sendMessageTextArea.border"
      borderRadius={10}
      {...gridProps}
    >
      {content}
    </Grid>
  )
})
