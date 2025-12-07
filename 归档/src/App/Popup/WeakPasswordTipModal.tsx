import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { Modal } from "~/components"
import { useGeometry } from "~/hooks"
import { operateUpdatePasswordModal, operateWeakPasswordModal } from "~/StateManager/Popup/processor"
import { Grid } from "~/system"
import weakPasswordManager from "~/utils/checkWeakPassword"

function WeakPasswordTipModal() {
  const geometry = useGeometry(document.querySelector("body"))
  const { t } = useTranslation()

  // 强制修改密码
  const isForcePassword = useMemo(() => {
    return weakPasswordManager.getISForceUpdate()
  }, [])

  const text = useMemo(() => {
    const passwordType = weakPasswordManager.getWeakPasswordType()

    if (passwordType === 2) {
      return t("弱密码提示2")
    }

    return t("弱密码提示1")
  }, [isForcePassword])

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
        {t("安全提醒")}
      </Grid>
      <Grid container color="confirmationModal.foregroundContent" justifyContent="center" mb={40} gap={20}>
        <div style={{ textAlign: "center", padding: "0 20px", wordBreak: "break-all" }}>{text}</div>
      </Grid>
      <Grid color="confirmationModal.foregroundContent">
        <div style={{ display: "flex", borderTop: "1px solid #ccc" }}>
          {!isForcePassword && (
            <div
              style={{
                flex: 1,
                textAlign: "center",
                borderRight: "1px solid #ccc",
                padding: "10px 0",
                cursor: "pointer",
              }}
              onClick={() => {
                operateWeakPasswordModal(false)
              }}
            >
              {t("取消")}
            </div>
          )}

          <div
            style={{ flex: 1, textAlign: "center", padding: "10px 0", cursor: "pointer" }}
            onClick={() => {
              operateWeakPasswordModal(false)
              operateUpdatePasswordModal(true)
            }}
          >
            {t("去修改")}
          </div>
        </div>
      </Grid>
    </Modal>
  )
}

export default WeakPasswordTipModal
