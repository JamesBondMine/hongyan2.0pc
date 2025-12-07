import { useBoolean, useMount } from "ahooks"
import { useTranslation } from "react-i18next"

import { Switch } from "~/components"
import { useFlashToast } from "~/hooks"
import { session } from "~/session"
import { getCurUser, getShowOffLineStatus } from "~/StateManager"
import { Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

import { SettingsCell, StyleSection, TopBack } from "./components"

export const PrivacySet: React.FC = () => {
  const [showOfflineStatus, { toggle: onShowOfflineStatusType, set: setVal }] = useBoolean(false)
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  useMount(async () => {
    const { showOfflineStatus } = await getCurUser(session.userId)
    setVal(showOfflineStatus === 1)
  })

  const onShowOfflineStatus = async () => {
    try {
      void getShowOffLineStatus(session.userId)
      onShowOfflineStatusType()
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }

  return (
    <StyleSection>
      <TopBack title={t("隐私设置")} />
      <Grid container color="accountSecurity.foreground" flexDirection="column" px={20}>
        <SettingsCell
          content="设置中心离线时长"
          descriptionNode="设置中心不展示离线时长"
          customNode={<Switch onChange={onShowOfflineStatus} checked={showOfflineStatus} />}
        />
      </Grid>
    </StyleSection>
  )
}
