import { t } from "i18next"
import { useMemo } from "react"

import { ConversationListStatus } from "~/App/Panel/ConversationsPanel"
import { Button } from "~/components"
import { useConversationModel } from "~/StateManager"
import { Grid } from "~/system"
import { useTheme } from "~/theme"

type Props = {
  listStatus: ConversationListStatus

  taggerListStatus: (key: ConversationListStatus) => void
}

export function ConversationListTabs(props: Props) {
  const { listStatus, taggerListStatus } = props
  const { theme } = useTheme()
  const conversationsUnread = useConversationModel("conversationsUnread")

  const tabsItems = useMemo(() => {
    return [
      {
        key: ConversationListStatus.ALL,
        label: t("消息"),
        value: conversationsUnread,
        isCurrent: ConversationListStatus.ALL === listStatus,
        isOnClick: true,
      },
      {
        key: ConversationListStatus.UNREAD,
        label: t("未读"),
        value: conversationsUnread,
        isCurrent: ConversationListStatus.UNREAD === listStatus,
        isOnClick: true,
      },
    ]
  }, [listStatus, conversationsUnread])

  return (
    <Grid container pt={16} pl={12}>
      {tabsItems.map((item) => {
        return (
          <Button
            // 如果没有未读就禁止点击
            // disabled={item.key === ConversationListStatus.UNREAD && item.value === 0}
            key={item.key}
            sx={{
              mr: 14,
              backgroundColor: item.isCurrent
                ? "linkContainer.linkItem.activeBgcolor"
                : theme.palette.mode === "dark"
                ? "transparent"
                : "#EFEFEF",
              color: item.isCurrent ? "#4791FF" : "#999",
            }}
            onClick={() => item.isOnClick && taggerListStatus(item.key)}
          >
            {item.label}
          </Button>
        )
      })}
    </Grid>
  )
}
