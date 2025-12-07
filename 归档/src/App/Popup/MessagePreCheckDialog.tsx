import { createPortal } from "react-dom"
import { useTranslation } from "react-i18next"

import { Button } from "~/components"
import { Modal } from "~/components"
import { useGeometry } from "~/hooks"
import { Grid } from "~/system"

import { ReactComponent as CloseIcon } from "./assets/icon-close.svg"
type Props = {
  onClose: () => void
  goSend: () => void
  goException: () => void
  isBtnDisabled: boolean
}

export const MessagePreCheckDialog = (props: Props) => {
  const { onClose, goSend, goException, isBtnDisabled } = props
  const { t } = useTranslation()
  const geometry = useGeometry(document.querySelector("body"))

  if (!geometry) {
    return null
  }

  return createPortal(
    <Modal
      className="zero-confirmation-modal"
      anchorX={geometry.center}
      anchorY={geometry.middle}
      placementX="CENTER"
      placementY="MIDDLE"
      zIndex={300}
      width={320}
      maxWidth={"90%"}
      p={20}
      pb={20}
      boxSizing="border-box"
      style={{ transform: "translateX(-50%) translateY(-50%) translateY(-10vh)", zIndex: 300 }}
    >
      <Grid container flexDirection="column" flexGrow={1}>
        <Grid container sx={{ cursor: "pointer" }} justifyContent="flex-end" onClick={onClose}>
          <CloseIcon fontSize={18} />
        </Grid>
        <Grid mb={18} color="confirmationModal.foregroundTitle" typography="confirmationModalTitle">
          {t("提示")}
        </Grid>
        <Grid color="confirmationModal.foregroundContent" typography="confirmationModalContent" flexGrow={1}>
          {t("所选会话存在异常，继续发送将排除异常会话")}
        </Grid>

        <Grid container justifyContent="flex-end" mt={40} gap={20}>
          <Button
            sx={{ color: "common.foreground", bgcolor: "messageForwardDialog.cancelButtonBackground" }}
            onClick={goException}
          >
            {t("异常详情")}
          </Button>
          <Button color="PRIMARY" onClick={goSend} disabled={isBtnDisabled}>
            {t("继续发送")}
          </Button>
        </Grid>
      </Grid>
    </Modal>,
    document.body,
  )
}
