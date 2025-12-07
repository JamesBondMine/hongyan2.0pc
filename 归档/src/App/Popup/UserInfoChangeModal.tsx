import { useCallback } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { Modal } from "~/components"
import { useGeometry } from "~/hooks"
import { session } from "~/session"
import { operateUserInfoChangeModal } from "~/StateManager/Popup/processor"
import { Grid } from "~/system"
import { resizeElectronMinWindow } from "~/utils"
import { useWebSocket } from "~/websocket"

export const UserInfoChangeModal = () => {
  const { t } = useTranslation()
  const geometry = useGeometry(document.querySelector("body"))
  const navigate = useNavigate()
  const { close } = useWebSocket()

  const handleReLogin = useCallback(() => {
    session.signOut()
    // 手动关闭长连接
    close()
    operateUserInfoChangeModal(false)
    resizeElectronMinWindow()
    navigate("/login")
  }, [close, navigate])

  if (!geometry) return null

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
      <Grid
        container
        color="confirmationModal.foregroundContent"
        justifyContent="center"
        mb={18}
        fontSize={18}
        fontWeight={700}
      >
        {t("提示")}
      </Grid>
      <Grid container color="confirmationModal.foregroundContent" justifyContent="center" mb={40}>
        {t("账号信息发生变化，请重新登录")}
      </Grid>
      <Grid
        container
        color="confirmationModal.btnActive"
        justifyContent="center"
        borderTop="1px solid #ccc"
        py={10}
        sx={{ cursor: "pointer" }}
        onClick={handleReLogin}
      >
        {t("重新登录")}
      </Grid>
    </Modal>
  )
}
