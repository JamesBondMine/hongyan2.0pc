import React from "react"
import { useTranslation } from "react-i18next"

import { ReactComponent as CloseIcon } from "~/App/View/assets/icon-close.svg"
import { Modal } from "~/components"
import { useGeometry } from "~/hooks"
import { Grid } from "~/system"

type Props = {
  title: string
  width?: number
  onCancel?(): void
  children: React.ReactNode
}

export function OuterShellTitleClose(props: Props) {
  const { title, onCancel } = props
  const { t } = useTranslation()
  const geometry = useGeometry(document.querySelector("body"))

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
      width={props.width || 524}
      boxSizing="border-box"
      style={{ transform: "translateX(-50%) translateY(-50%) translateY(-10vh)", zIndex: 300 }}
    >
      <Grid container flexDirection={"column"} alignItems={"center"}>
        <Grid
          sx={{
            width: "100%",
            borderBottom: "1px solid ",
            borderColor: "tips.borderColor",
            position: "relative",
          }}
          py={20}
          container
          justifyContent={"center"}
        >
          <Grid
            sx={{
              fontSize: "confirmationModalTitle.fontSize",
              lineHeight: "confirmationModalTitle.lineHeight",
              color: "common.foreground",
            }}
          >
            {title}
          </Grid>
          {Boolean(onCancel) && (
            <Grid
              sx={{
                cursor: "pointer",
                position: "absolute",
                right: 28,
              }}
              onClick={onCancel}
            >
              <CloseIcon width={12} height={12} />
            </Grid>
          )}
        </Grid>
        <Grid sx={{ width: "100%" }}>{props.children}</Grid>
      </Grid>
    </Modal>
  )
}
