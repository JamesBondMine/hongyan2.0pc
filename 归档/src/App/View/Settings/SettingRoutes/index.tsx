import { styled } from "@mui/system"
import { ReactNode, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { ReactComponent as NetworkSpeedIcon } from "~/App/Login/assets/icon-networkSpeed.svg"
import { IconButton, Switch } from "~/components"
import { UpdateDot } from "~/components/UpdateDot"
import { useSettingState } from "~/hooks"
import { operateNetworkDetectionModal } from "~/StateManager/Popup/processor"
import { useTheme } from "~/theme"
import { useTranslationSwitch } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ReactComponent as SettingsIcon } from "../../../Sidebar/assets/icon-settings.svg"

import { ReactComponent as AboutIcon } from "./assets/icon-about.svg"
import { ReactComponent as AccountIcon } from "./assets/icon-account.svg"
import { ReactComponent as DarkThemeIconOther } from "./assets/icon-dark-theme.svg"
import { ReactComponent as DarkThemeIcon } from "./assets/icon-dark.svg"
import { ReactComponent as FavoritesIcon } from "./assets/icon-favorite.svg"
import { ReactComponent as NotificationIcon } from "./assets/icon-notification.svg"
import { ReactComponent as PrivacyIcon } from "./assets/icon-privacy.svg"
import { ReactComponent as RightClickIcon } from "./assets/icon-right-click.svg"
import { ReactComponent as ShortcutKeyIcon } from "./assets/icon-shortcut-key.svg"
import { ReactComponent as TranslateIcon } from "./assets/icon-translate.svg"

// import { Grid } from "~/system"

interface SettingItems {
  icon: ReactNode
  darkIcon?: ReactNode
  name: string | ReactNode
  path: string
  marginBottom?: boolean
}
const SettingRoutes = () => {
  const { t } = useTranslation()
  const isShowTranslation = useTranslationSwitch()

  const settingItems: SettingItems[] = useMemo(() => {
    const settingList = [
      { icon: <FavoritesIcon />, name: t("我的收藏"), path: "favorites" },
      { icon: <AccountIcon />, name: t("账号与安全"), path: "accountSecurity" },
      { icon: <PrivacyIcon />, name: t("隐私设置"), marginBottom: true, path: "privacy" },
      { icon: <TranslateIcon />, name: t("翻译管理"), marginBottom: true, path: "translate" },
      { icon: <SettingsIcon />, name: t("通用"), path: "general" },
      { icon: <NotificationIcon />, name: t("新消息通知"), path: "notifications" },
      { icon: <ShortcutKeyIcon />, name: t("快捷键"), path: "shortcutKey" },
      {
        icon: <NetworkSpeedIcon width="20px" height="20px" />,
        name: "网络检测",
        marginBottom: true,
        path: "networkDetection",
      },
      {
        icon: <AboutIcon />,
        name: <UpdateDot>{t("关于我们")}</UpdateDot>,
        path: "about",
      },
      { icon: <DarkThemeIcon />, darkIcon: <DarkThemeIconOther />, name: t("夜间模式"), path: "darkMode" },
    ]

    return settingList.filter((item) => (item.path === "translate" ? isShowTranslation : true))
  }, [t, isShowTranslation])
  const navigate = useNavigate()
  const [themeMode, setThemeMode] = useSettingState("themeMode")
  const { theme } = useTheme()
  const handleClick = (path: string) => {
    navigate(`/settings/${path}`)
  }

  const handleMenuClick = (path: string) => {
    if ("networkDetection" === path) {
      operateNetworkDetectionModal(true)

      return
    }

    if (path !== "darkMode") {
      handleClick(path)
    }
  }

  return (
    <>
      {settingItems.map((item) => {
        const { path, icon, darkIcon, name, marginBottom } = item

        return (
          <StyleSettingRouteMenu
            key={path}
            onClick={() => handleMenuClick(path)}
            cursor={path === "darkMode" ? "auto" : "pointer"}
            style={{ marginBottom: marginBottom ? "10px" : 0 }}
          >
            <StyleMenuLeft
              sx={{
                "& svg *": {
                  fill: theme.palette.panelControlButton.foreground,
                },
              }}
            >
              {theme.palette.mode === "dark" ? darkIcon || icon : icon}
              <span style={{ marginLeft: "8px", fontSize: 14 }}>{name}</span>
            </StyleMenuLeft>
            {path === "darkMode" ? (
              <Switch
                onChange={() => setThemeMode(themeMode === "DARK" ? "LIGHT" : "DARK")}
                checked={themeMode === "DARK"}
              />
            ) : (
              <IconButton style={{ paddingRight: 0 }} iconNode={<RightClickIcon />} />
            )}
          </StyleSettingRouteMenu>
        )
      })}
    </>
  )
}
const StyleSettingRouteMenu = styled("div")<{ cursor: string }>(({ theme, cursor }) => ({
  height: "52px",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  padding: "0 20px",
  cursor,
  color: `${theme.palette.mode === "dark" ? "#C7D0DD" : "#333333"}`,
  background: `${theme.palette.mode === "dark" ? "#1C2025" : "#fff"}`,
}))
const StyleMenuLeft = styled("div")(() => ({
  display: "flex",
  alignItems: "center",
}))
export default SettingRoutes
