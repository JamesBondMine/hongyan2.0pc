import { useCallback } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { Modal } from "~/components"
import { useGeometry } from "~/hooks"
import { login } from "~/services"
import { session } from "~/session"
import { EntityModeType, popupModule, setForbiddenUserModal } from "~/StateManager"
import { Grid } from "~/system"
import { resizeElectronMinWindow } from "~/utils"

type Props = { data: EntityModeType }

export const ForbiddenUserModal = (props: Props) => {
  const { data } = props
  const { t } = useTranslation()
  const geometry = useGeometry(document.querySelector("body"))
  // const switchConversation = useSwitchConversation()
  const navigate = useNavigate()
  const onConfirmForbidden = useCallback(() => {
    session.signOut()
    popupModule.dispatch(setForbiddenUserModal())
    // void switchConversation(undefined)

    resizeElectronMinWindow()
    navigate("/login")
  }, [navigate])
  const appUnseal = async () => {
    let banType = 1
    let code = ""

    // 账号封禁
    if (data && data?.type === 2) {
      banType = 1
      code = data?.message || session.username
    }

    // IP封禁
    if (data && data?.type === 10) {
      banType = 2
      code = data?.message || session.publicIp
    }

    // 设备封禁
    if (data && data?.type === 11) {
      banType = 3
      code = data?.message || session.deviceUuid
    }

    await login.applyUnban({ banType, code })
    // void switchConversation(undefined)
    session.signOut()
    popupModule.dispatch(setForbiddenUserModal())

    resizeElectronMinWindow()
    navigate("/login")
  }

  const renderContent = () => {
    if (!data || !data.type) return null

    switch (data.type) {
      case 2:
        return t("该账号被禁用")
      case 10:
        return `${t("当前IP")} ${data?.message || session.publicIp} ${t("已被封禁")}`
      case 11:
        return `${t("当前设备")} ${data?.message || session.deviceUuid} ${t("已被封禁")}`
      case 12:
        return t(`此账号已在当前设备登录`)
    }

    // if (data && data?.type === 2) {
    //   // if (data.userId) {
    //   //   return `${t("当前账号")} ${session.username} ${t("已被封禁")}`
    //   // } else {
    //   return `${t("该账号被禁用")}`
    //   // }
    // }
    //
    // if (data && data?.type === 10) {
    //   return `${t("当前IP")} ${data?.message || ""} ${t("已被封禁")}`
    // }
    //
    // if (data && data?.type === 11) {
    //   return `${t("当前设备")} ${data.userId ? session.deviceUuid : data.message} ${t("已被封禁")}`
    // }
    //
    // if (data && data?.type === 12) {
    //   return t(`此账号已在当前设备登录`)
    // }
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
      width={320}
      pt={20}
      boxSizing="border-box"
      style={{ transform: "translateX(-50%) translateY(-50%) translateY(-10vh)", zIndex: 300 }}
    >
      <Grid container color="confirmationModal.foregroundContent" justifyContent="center" mb={18} gap={20}>
        {t("提示")}
      </Grid>
      <Grid container color="confirmationModal.foregroundContent" justifyContent="center" mb={40} gap={20}>
        <div style={{ textAlign: "center", padding: "0 20px", wordBreak: "break-all" }}>{renderContent()}</div>
      </Grid>
      <Grid color="confirmationModal.foregroundContent">
        <div style={{ display: "flex", borderTop: "1px solid #ccc" }}>
          {location.pathname !== "/login" && (
            <div
              style={{
                flex: 1,
                textAlign: "center",
                borderRight: "1px solid #ccc",
                padding: "10px 0",
                cursor: "pointer",
              }}
              onClick={onConfirmForbidden}
            >
              {t("退出登录")}
            </div>
          )}
          {/* 此账号已在当前设备登录的时候不显示申请解封按钮 */}
          {data?.type != 12 && (
            <div style={{ flex: 1, textAlign: "center", padding: "10px 0", cursor: "pointer" }} onClick={appUnseal}>
              {t("申请解封")}
            </div>
          )}
        </div>
      </Grid>
    </Modal>
  )
}
