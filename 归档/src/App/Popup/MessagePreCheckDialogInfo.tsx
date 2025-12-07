import { createPortal } from "react-dom"
import { useTranslation } from "react-i18next"

import { Modal, EntityAvatar, Divider, IEntityWithAvatar } from "~/components"
import { useGeometry } from "~/hooks"
import { MessageForPreCheckRes } from "~/services/java/biz-sdk/MessageService"
import { Grid } from "~/system"

import { ReactComponent as CloseIcon } from "./assets/icon-close.svg"
type Props = {
  width?: number
  onClose: () => void
  messagePreCheckInfo: MessageForPreCheckRes[]
}

export const MessagePreCheckDialogInfo = (props: Props) => {
  const { onClose, messagePreCheckInfo, width } = props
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
      width={380}
      maxWidth={"90%"}
      boxSizing="border-box"
      style={{ transform: "translateX(-50%) translateY(-50%)", zIndex: 300 }}
    >
      <Grid container flexDirection="column" flexWrap="nowrap" position="relative">
        <Grid container position="absolute" top={20} right={20} sx={{ cursor: "pointer" }} onClick={onClose}>
          <CloseIcon />
        </Grid>
        <Grid container justifyContent="center" py={20}>
          <Grid color="groupAnnouncementDetailsModal.foregroundTitle">{"异常详情"}</Grid>
        </Grid>
        <Divider mx={15} my={0} />
      </Grid>
      <Grid
        container
        flexGrow={1}
        flexWrap="nowrap"
        direction="column"
        py={10}
        px={15}
        gap={16}
        height={400}
        sx={{ overflowY: "auto" }}
      >
        {messagePreCheckInfo?.map((item) => (
          <Grid
            key={item.dialogInfo.dialogId}
            container
            color="confirmationModal.foregroundContent"
            alignItems="center"
            justifyContent="space-between"
            gap={20}
          >
            <Grid container alignItems="center" justifyContent="center">
              <EntityAvatar entity={item.dialogInfo as unknown as IEntityWithAvatar} size={32} mr={10} />
              <Grid
                display="block"
                fontSize={14}
                color="entityCard.foregroundTitle"
                overflow="hidden"
                whiteSpace="nowrap"
                textOverflow="ellipsis"
                title={item.dialogInfo?.nickname}
              >
                {item.dialogInfo?.nickname
                  ? item.dialogInfo.nickname.length > 10
                    ? item.dialogInfo.nickname.slice(0, 10) + "..."
                    : item.dialogInfo.nickname
                  : ""}
              </Grid>
            </Grid>
            <Grid fontSize={12} color="#F93A2F">
              {item?.exceptionInfo?.message}
            </Grid>
          </Grid>
        ))}
      </Grid>
    </Modal>,
    document.body,
  )
}
