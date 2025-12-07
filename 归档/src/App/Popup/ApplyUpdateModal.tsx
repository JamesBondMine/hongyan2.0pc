import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Modal } from "~/components"
import { useGeometry } from "~/hooks"
import { ApplyUpdate, popupModule, setApplyUpdateModal } from "~/StateManager"
import { Button, Grid } from "~/system"
import { useTheme } from "~/theme"
import { makeFileUrl } from "~/utils"
import weakPasswordManager from "~/utils/checkWeakPassword"

import { ReactComponent as CloseIcon } from "./assets/icon-close.svg"
import { ReactComponent as NewIcon } from "./assets/icon-new.svg"
import { ReactComponent as UpdateIcon } from "./assets/icon-update-version.svg"

type Props = { data: ApplyUpdate }
export const ApplyUpdateModal = (props: Props) => {
  const { data } = props
  const { forceUpdate, updateDescription, versionNumber, storeUrl } = data
  const { t } = useTranslation()
  const { theme } = useTheme()
  const [filePath, setFilePath] = useState("")
  const [isDisabled, setIsDisabled] = useState(false)
  const geometry = useGeometry(document.querySelector("body"))
  const onESC = () => {
    if (window.__ELECTRON_CONTEXT_BRIDGE__) {
      window.__ELECTRON_CONTEXT_BRIDGE__.closeApp()
    }
  }
  const onCloseModal = () => {
    popupModule.dispatch(setApplyUpdateModal(undefined))
  }

  const onUpdateNow = () => {
    if (window.__ELECTRON_CONTEXT_BRIDGE__ && storeUrl) {
      setIsDisabled(true)
      // 下载地址
      const downloadUrl = makeFileUrl(storeUrl)
      // 进行下载
      window.__ELECTRON_CONTEXT_BRIDGE__.startDownload({ storeUrl: downloadUrl, versionNumber })
      // 暂无此逻辑，后续产品优化 'https://edge2.oss-ap-southeast-1.aliyuncs.com/lastest/AleIm-mac-x64.dmg'
      window.__ELECTRON_CONTEXT_BRIDGE__.downloadEnd((_event: unknown, val: { done: string }) => {
        setFilePath(val.done)
        setIsDisabled(false)
      })
    }
  }

  if (!geometry) {
    return null
  }

  return (
    <Modal
      className="zero-confirmation-modal"
      anchorX={geometry.center}
      anchorY={geometry.middle}
      placementX="CENTER"
      placementY="MIDDLE"
      zIndex={300}
      width={400}
      maxWidth="90%"
      height={608}
      boxSizing="border-box"
      style={{
        transform: "translateX(-50%) translateY(-50%)",
        zIndex: 300,
        backgroundColor: "rgba(0, 0, 0, 0)",
      }}
    >
      <Grid
        sx={{
          position: "relative",
          maxHeight: "calc(100% - 100px)",
          background:
            theme.palette.mode === "dark" ? "rgba(46, 48, 51, 1)" : "linear-gradient(180deg, #f5f8ff 0%, #faf7fa 100%)",
          top: 100,
          borderRadius: 10,
          paddingBottom: 20,
        }}
      >
        <Grid
          sx={{
            position: "relative",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-evenly",
            height: 90,
            borderRadius: "10px 10px 0 0",
            padding: "10px 20px 0",
            background:
              theme.palette.mode === "dark"
                ? "linear-gradient(180deg, rgba(71, 145, 255, 0.6) 0%, rgba(255, 255, 255, 0) 100%)"
                : "linear-gradient(180deg, #E2EBFF 0%, #EBF1FF 45px, rgba(253, 254, 255, 0.417292) 90px, rgba(255, 255, 255, 0.36) 100%)",
          }}
        >
          <Grid display="flex" justifyContent="space-between">
            <Grid
              sx={{
                fontSize: 16,
                fontWeight: 400,
                color: theme.palette.mode === "dark" ? "rgba(255, 255, 255, 1)" : "rgba(24, 28, 47, 1)",
              }}
            >
              {t("发现新版本")}
              <NewIcon style={{ marginBottom: -2, marginLeft: 4 }} />
            </Grid>
            {!forceUpdate && <CloseIcon style={{ cursor: "pointer" }} onClick={onCloseModal} />}
          </Grid>
          <Grid
            sx={{
              fontSize: 14,
              fontWeight: 400,
              color: theme.palette.mode === "dark" ? "rgba(255, 255, 255, 1)" : "rgba(102, 102, 102, 1)",
            }}
          >
            {t("升级到最新版本")}v{versionNumber}
            {forceUpdate ? "，" : ""}
            {forceUpdate && <span style={{ color: "red" }}>{t("如不更新将无法使用客户端")}</span>}
          </Grid>
          <UpdateIcon style={{ position: "absolute", zIndex: 1, bottom: -20, right: 0, height: 80 }} />
        </Grid>
        <Grid
          sx={{
            padding: 10,
            margin: "0px 20px",
            minHeight: 160,
            background: theme.palette.mode === "dark" ? "rgba(23, 24, 25, 1)" : "#fff",
            position: "relative",
            borderRadius: 6,
            fontSize: 12,
            fontWeight: 400,
            color: theme.palette.mode === "dark" ? "rgba(194, 197, 204, 1)" : "rgba(102, 102, 102, 1)",
            zIndex: 2,
            lineHeight: "20px",
          }}
        >
          <Grid>{t("本次更新")}</Grid>
          {updateDescription?.split("\n").map((item, index) => (
            <Grid key={index}>{item}</Grid>
          ))}
        </Grid>
        {filePath !== "" ? (
          <Grid sx={{ padding: "10px 26px", fontSize: 12, fontWeight: 400, color: "#999", lineHeight: "20px" }}>
            <Grid>{t("下载中")}</Grid>
            <Grid>
              {t("文件保存路径")}: {filePath}
            </Grid>
          </Grid>
        ) : (
          <Grid display="flex" justifyContent="space-between" sx={{ padding: "16px 26px 0" }}>
            <Button
              sx={{
                color: theme.palette.mode === "dark" ? "rgba(194, 197, 204, 1)" : "rgba(51, 51, 51, 1)",
                height: 30,
                lineHeight: "30px",
                fontSize: 14,
                cursor: "pointer",
              }}
              onClick={forceUpdate ? onESC : onCloseModal}
            >
              {forceUpdate ? t("退出软件") : t("暂不更新")}
            </Button>
            <Button
              sx={{
                color: "#fff",
                borderRadius: "6px",
                background: !isDisabled ? "#4791FF" : "rgba(71, 145, 255, 0.4)",
                height: 30,
                lineHeight: "30px",
                padding: "0 8px",
                fontSize: 14,
                cursor: "pointer",
              }}
              disabled={isDisabled}
              onClick={onUpdateNow}
            >
              {t("立即更新")}
            </Button>
          </Grid>
        )}
      </Grid>
      <Grid container color="confirmationModal.foregroundContent" justifyContent="center" mb={18} gap={20} />
    </Modal>
  )
}
