import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import Storage from "store"

import { IPhoneUserAgent, OssStorage, POLICY_URL } from "~/constant"
import { useFlashToast, useSettingState, useSwitchConversation } from "~/hooks"
import { UnifiedNavigationService } from "~/services/java/netWorkLink"
import { session } from "~/session"
import { popupModule, setApplyUpdateModal } from "~/StateManager"
import { Box, Button, Grid } from "~/system"
import { useTheme } from "~/theme"
import { clearLocalDBCache, resizeElectronMinWindow } from "~/utils"
import { getFullAppVersion } from "~/utils/common"
import { cleanupAllCacheFile } from "~/utils/fileCache"
import { exportLogs } from "~/utils/logger"
import { handleReportLog } from "~/utils/logUpload"
import { clearUploadFileCache } from "~/utils/reUpload"
import { useWebSocket } from "~/websocket"

import { useGetLatestVersion } from "../useInitApp"

import { ReactComponent as ClearIcon } from "./assets/icon-clear.svg"
import { ReactComponent as RenewIcon } from "./assets/icon-renew.svg"
import { StyleSection, TopBack } from "./components"

export const AboutUs: React.FC = () => {
  const { theme } = useTheme()
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const onLatestVersion = useGetLatestVersion()
  // 删除账号相关操作
  const navigate = useNavigate()
  const switchConversation = useSwitchConversation()

  const packageVersion = useMemo(() => getFullAppVersion(), [])

  const [languageKey, setLanguageKey] = useSettingState("languageKey")

  // 退出登录时注销隐藏快捷键
  const unregisterHotkey = useCallback(() => {
    if (window.__ELECTRON_CONTEXT_BRIDGE__) {
      window.__ELECTRON_CONTEXT_BRIDGE__.hideHotkey({
        shortcut: "",
        action: "hide",
        preValue: Storage.get("HIDE_HOTKEY"),
      })
    }
  }, [Storage.get("HIDE_HOTKEY")])
  // 清除本地缓存
  const { close } = useWebSocket()
  const handleSignOut = useCallback(() => {
    switchConversation(undefined)
    session.signOut()
    resizeElectronMinWindow()
    navigate("/login")
    close()
    unregisterHotkey()
  }, [])
  const clearLocalCache = async () => {
    try {
      await clearLocalDBCache()
      cleanupAllCacheFile()
      clearUploadFileCache()
      const serviceId = Storage.get(OssStorage.CORPORATE_NUMBER)

      if (serviceId) {
        UnifiedNavigationService.clearLocalConfig(serviceId)
      }

      flashToast(t("清除缓存成功提示"))
      handleSignOut()
    } catch (error) {
      flashToast(t("清除缓存失败提示"))
    }
  }
  const isShowUpdateButton = useMemo(() => {
    const applyUpdate = Storage.get("ApplyUpdate")

    if (!applyUpdate) return false

    const { versionNumber } = applyUpdate

    return versionNumber !== packageVersion
  }, [packageVersion])

  let clickCount = 0
  let lastClickTime = 0
  // 1秒钟点击四次后激活快捷键
  const openToolkey = () => {
    const currentTime = new Date().getTime()

    if (currentTime - lastClickTime < 1000) {
      clickCount++

      if (clickCount === 7) {
        if (window.__ELECTRON_CONTEXT_BRIDGE__) {
          window.__ELECTRON_CONTEXT_BRIDGE__.opentoolkey()
          clickCount = 0
        }
      }
    } else {
      clickCount = 1
    }

    lastClickTime = currentTime
  }
  const onUpdate = async () => {
    await onLatestVersion()

    const applyUpdate = Storage.get("ApplyUpdate")

    popupModule.dispatch(setApplyUpdateModal({ ...applyUpdate }))
  }
  const logReporting = async () => {
    await handleReportLog()
    flashToast(t("日志上报成功"))
  }
  const onClickCreateChildWindow = useCallback(
    (type: string) => () => {
      const newLanguage = () => {
        const rawLanguage: Record<string, string> = {
          en: "3",
          "zh-Hant": "2",
          "zh-Hans": "1",
        }

        return rawLanguage[languageKey as string]
      }

      const url = `${POLICY_URL}?showType=${type}&lan=${newLanguage()}`

      if (window.__ELECTRON_CONTEXT_BRIDGE__) {
        window.__ELECTRON_CONTEXT_BRIDGE__.createChildWindow({ url, userAgent: IPhoneUserAgent })
      }
    },
    [languageKey],
  )

  // 导出日志
  async function handleExportLogs() {
    const result = await exportLogs()
    const { success, message = "unknown" } = result || {}

    // 统一处理失败状态
    if (!success || !message) return flashToast(t("操作失败"))

    // 使用 switch 优化多条件分支
    switch (message) {
      case "empty":
        flashToast(t("暂无日志"))
        break
      case "canceled":
        // 取消操作无需提示
        break
      default:
        // 仅当有实际导出行为时提示成功
        flashToast(t("操作成功"))
    }
  }

  return (
    <StyleSection>
      <TopBack title={t("关于我们")} />
      <Grid container color="accountSecurity.foreground" flexDirection="column" px={20} mt={20}>
        <Box
          component={"div"}
          sx={{
            paddingBottom: "20px",
            borderBottom: "1px solid #F6F6F6",
          }}
        >
          <Grid
            sx={{
              display: "flex",
              alignItems: "center",
              "& svg *": { fill: theme.palette.panelControlButton.foreground },
            }}
          >
            <ClearIcon style={{ marginRight: "10px", fontSize: "14px" }} /> {t("清除缓存按钮文字")}
          </Grid>
          <Grid mt={10} fontSize={14}>
            {t("为节省空间可点击清理缓存")}
          </Grid>
          <Grid mt={20}>
            <Button
              sx={{
                color: "#fff",
                borderRadius: "4px",
                background: "#4791FF",
                minWidth: "84px",
                height: "30px",
                cursor: "pointer",
              }}
              onClick={clearLocalCache}
            >
              {t("清除缓存按钮文字")}
            </Button>
          </Grid>
        </Box>
        <Box
          component={"div"}
          sx={{
            paddingBottom: "20px",
            borderBottom: "1px solid #F6F6F6",
            marginTop: "20px",
          }}
        >
          <Grid
            sx={{
              display: "flex",
              alignItems: "center",
              "& svg *": { fill: theme.palette.panelControlButton.foreground },
            }}
          >
            <RenewIcon style={{ marginRight: "10px", fontSize: "14px" }} /> {t("设置中心检查更新")}
          </Grid>
          <Grid mt={10} onClick={openToolkey} fontSize={14}>
            {t("设置中心当前版本")}:&nbsp;{packageVersion}
          </Grid>
          <Grid mt={20}>
            {isShowUpdateButton && (
              <Button
                sx={{
                  color: "#fff",
                  borderRadius: "4px",
                  background: "#4791FF",
                  minWidth: "136px",
                  height: "30px",
                  cursor: "pointer",
                }}
                onClick={onUpdate}
              >
                {t("发现新版本")} NEW
              </Button>
            )}
          </Grid>
        </Box>
        <Box
          component={"div"}
          sx={{
            paddingBottom: "20px",
            marginTop: "20px",
          }}
        >
          <Grid sx={{ display: "flex", alignItems: "center" }}>{t("设置中心关于我们")}</Grid>
          {/* <Grid mt={20}>
            <Agreement
              style={{ marginBottom: "10px", fontSize: "14px", lineHeight: "20px" }}
              content="服务协议"
              // onClick={onClickCreateChildWindow("2")}
            />
            <Agreement
              style={{ fontSize: "14px", lineHeight: "20px" }}
              content="隐私政策"
              // onClick={onClickCreateChildWindow("1")}
            />
          </Grid>*/}
          <Grid mt={20}>
            <Button
              sx={{
                color: "#fff",
                borderRadius: "4px",
                background: "#4791FF",
                minWidth: "84px",
                height: "30px",
                cursor: "pointer",
              }}
              onClick={logReporting}
            >
              {t("日志上报")}
            </Button>
          </Grid>
          <Grid mt={20}>
            <Button
              sx={{
                color: "#fff",
                borderRadius: "4px",
                background: "#4791FF",
                minWidth: "84px",
                height: "30px",
                cursor: "pointer",
              }}
              onClick={handleExportLogs}
            >
              {t("导出日志")}
            </Button>
          </Grid>
        </Box>
      </Grid>
    </StyleSection>
  )
}
