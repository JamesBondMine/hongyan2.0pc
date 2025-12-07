import { useCallback } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { useKeyboardShortcut } from "~/hooks"
import { session } from "~/session"
import { Grid } from "~/system"
import { setCurrentUserConfigDB } from "~/utils"

import { TopBack, StyleSection, SettingsHotkeyInput } from "./components"
export const ShortCutKey: React.FC = () => {
  const { t } = useTranslation()
  const { shortcut: hideShortcut, handleKeyDown: onHideKeyDown } = useKeyboardShortcut(Storage.get("HIDE_HOTKEY"))

  // 处理显示隐藏快捷键的 blur 事件，并保存快捷键到本地存储
  const onHideBlur = useCallback(
    (clear?: string) => {
      const preValue = Storage.get("HIDE_HOTKEY")

      if (window.__ELECTRON_CONTEXT_BRIDGE__) {
        if (clear) {
          window.__ELECTRON_CONTEXT_BRIDGE__.hideHotkey({
            shortcut: "",
            action: "hide",
            preValue,
          })
          Storage.remove("HIDE_HOTKEY")
          setCurrentUserConfigDB({ userId: session.userId, winShowHideHotkey: "" })
        } else {
          window.__ELECTRON_CONTEXT_BRIDGE__.hideHotkey({
            shortcut: hideShortcut,
            action: "hide",
            preValue,
          })
          Storage.set("HIDE_HOTKEY", hideShortcut)
          setCurrentUserConfigDB({ userId: session.userId, winShowHideHotkey: hideShortcut })
        }
      }
    },
    [hideShortcut],
  )

  return (
    <StyleSection>
      <TopBack title={t("快捷键")} />
      <Grid container color="accountSecurity.foreground" flexDirection="column" px={20}>
        <SettingsHotkeyInput
          label="设置中心显示隐藏"
          placeholder={t("设置中心点击设置快捷键")}
          value={hideShortcut}
          onKeyDown={onHideKeyDown}
          onBave={onHideBlur}
        />
      </Grid>
    </StyleSection>
  )
}
