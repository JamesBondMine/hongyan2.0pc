import { useRequest } from "ahooks"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { GroupMember } from "~/entities"
import { useGetUserById } from "~/hooks"
import { users } from "~/services"
import { Box } from "~/system"
import type { EntityId } from "~/utils"

export type NotificationMessageContentNicknameProps = {
  records?: Record<string, GroupMember>
  userId: EntityId
}
export const impossibleNickName = new Array(36).fill(1).toString()

const NotificationMessageContentNickname: React.FC<NotificationMessageContentNicknameProps> = ({ records, userId }) => {
  const user = useGetUserById(userId)
  const [nickname, setNickname] = useState(
    records ? records[userId]?.remarks || records[userId]?.nickname : user?.remarks || user?.nickname,
  )
  const { runAsync } = useRequest(async () => users.fetchUser(userId, true), {
    manual: true,
    cacheKey: `user-${userId}`,
  })

  useEffect(() => {
    if (!nickname) {
      runAsync()
        .then((userResponse) => {
          setNickname(userResponse?.remarks || userResponse?.nickname)
        })
        .catch(() => {
          // 忽略错误
        })
    }
  }, [nickname, runAsync])

  return <>{nickname}</>
}

export type NotificationMessageContentProps = {
  content: string
  records?: Record<string, GroupMember>
  direct?: boolean
}

export const NotificationMessageContent: React.FC<NotificationMessageContentProps> = ({ content, records, direct }) => {
  const { t } = useTranslation()
  const rs = content.split(/(\v.+?\v)/).map((fragment, index) => {
    if (!fragment.startsWith("\v")) {
      return (
        <Box key={index} sx={{ px: 2 }}>
          {fragment}
        </Box>
      )
    }

    const val = fragment.slice(1, -1) //脱去两侧'\v'

    return (
      <Box key={index} component="span">
        <Box component="span">{t("左引号")}</Box>
        <Box sx={{ color: "messageContent.atFragmentForeground" }} component="span">
          {direct ? val : <NotificationMessageContentNickname records={records} userId={val} />}
        </Box>
        <Box component="span">{t("右引号")}</Box>
      </Box>
    )
  })

  return <>{rs}</>
}
