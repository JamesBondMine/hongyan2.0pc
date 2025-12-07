import { useCallback, useEffect } from "react"
import { useTranslation } from "react-i18next"

import { UpdateDot } from "~/components/UpdateDot"
import { useGetAcitveSection, useSettingState } from "~/hooks"
import { settingsSlice, useAppDispatch } from "~/store"
import { Grid } from "~/system"

import { ReactComponent as AboutUsIcon } from "./assets/icon-about-us.svg"
import { ReactComponent as AccountSecurityIcon } from "./assets/icon-account-security.svg"
import { ReactComponent as GeneralIcon } from "./assets/icon-general.svg"
import { ReactComponent as NewMessageIcon } from "./assets/icon-new-message.svg"
import { ReactComponent as ShortcutKeysIcon } from "./assets/icon-shortcut-keys.svg"
import { ReactComponent as TranslationIcon } from "./assets/icon-translation.svg"
import { ContactsPanelCard } from "./ContactsPanelCard"

/**
 * 设置面版
 *
 * @returns 设置面版节点
 */
export const SettingsPanel: React.FC = () => {
  const { t } = useTranslation()

  const [settingsViewKey, _] = useSettingState("settingsViewKey")
  const [, setViewKey] = useSettingState("viewKey")
  useEffect(() => {
    settingsViewKey && setViewKey(settingsViewKey)
  }, [settingsViewKey, setViewKey])

  const dispatch = useAppDispatch()
  const getActiveSection = useGetAcitveSection()
  const onActiveSection = useCallback(
    (item: string) => () => {
      dispatch(settingsSlice.actions.setActiveSection(item))

      const targetElement = document.getElementById(item)

      if (targetElement) {
        targetElement.scrollIntoView({
          behavior: "auto",
          block: "start",
        })
      }
    },
    [dispatch],
  )

  return (
    <>
      <Grid
        container
        pt={20}
        pl={12}
        pb={16}
        fontWeight={500}
        fontSize={16}
        color="settings.foreground"
        typography="title"
      >
        {t("设置")}
      </Grid>
      <ContactsPanelCard
        number={0}
        selected={getActiveSection === "ACCOUNT_SECURITY"}
        iconNode={<AccountSecurityIcon />}
        titleNode={t("账号与安全")}
        onClick={onActiveSection("ACCOUNT_SECURITY")}
      />
      <ContactsPanelCard
        number={0}
        selected={getActiveSection === "UNIVERSAL"}
        iconNode={<GeneralIcon />}
        titleNode={t("通用")}
        onClick={onActiveSection("UNIVERSAL")}
      />
      <ContactsPanelCard
        number={0}
        selected={getActiveSection === "TRANSLATION_MANAGEMENT"}
        iconNode={<TranslationIcon />}
        titleNode={t("翻译管理")}
        onClick={onActiveSection("TRANSLATION_MANAGEMENT")}
      />
      <ContactsPanelCard
        number={0}
        selected={getActiveSection === "NEW_MESSAGE_NOTIFICATION"}
        iconNode={<NewMessageIcon />}
        titleNode={t("新消息通知")}
        onClick={onActiveSection("NEW_MESSAGE_NOTIFICATION")}
      />
      <ContactsPanelCard
        number={0}
        selected={getActiveSection === "SHORTCUT_KEYS"}
        iconNode={<ShortcutKeysIcon />}
        titleNode={t("快捷键")}
        onClick={onActiveSection("SHORTCUT_KEYS")}
      />
      <ContactsPanelCard
        number={0}
        selected={getActiveSection === "ABOUT_US"}
        iconNode={<AboutUsIcon />}
        titleNode={<UpdateDot>{t("关于我们")}</UpdateDot>}
        onClick={onActiveSection("ABOUT_US")}
      />
    </>
  )
}
