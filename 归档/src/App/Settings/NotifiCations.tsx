import { styled } from "@mui/system"
import { useBoolean } from "ahooks"
import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { Switch } from "~/components"
import { session } from "~/session"
import { Grid } from "~/system"
import { setCurrentUserConfigDB } from "~/utils"

import { SettingsCell } from "./components"
import { TopBack, StyleSection } from "./components"
export const NotifiCations: React.FC = () => {
  const [audioNotificationSwhitch, { toggle: onAudioNotification }] = useBoolean(Storage.get("ENABLE_NOTIFICATIONS"))
  const { t } = useTranslation()
  useEffect(() => {
    Storage.set("ENABLE_NOTIFICATIONS", audioNotificationSwhitch)
    setCurrentUserConfigDB({ userId: session.userId, systemNotification: audioNotificationSwhitch })
  }, [audioNotificationSwhitch])

  return (
    <StyleSection>
      <TopBack title={t("新消息通知")} />
      <Grid container color="accountSecurity.foreground" flexDirection="column" px={20}>
        <SettingsCell
          content="设置中心声音通知"
          descriptionNode="设置中心开启或关闭信息通知"
          customNode={<Switch onChange={onAudioNotification} checked={audioNotificationSwhitch} />}
        />
      </Grid>
    </StyleSection>
  )
}
