import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { Modal } from "~/components"
import { SystemNotificationsType } from "~/entities"
import { useSystemNotificationDateilModal } from "~/hooks"
// import { messagesSlice, useAppDispatch } from "~/store"
import { setSystemNotificationDetailsModal, popupModule } from "~/StateManager"
import { Grid, Image } from "~/system"
import { makeFileUrl, formatSystemNotificationDate } from "~/utils"

export const SystemNotificationDateilModal = () => {
  const { t } = useTranslation()

  const systemNotificationDateilModal = useSystemNotificationDateilModal()

  // const dispatch = useAppDispatch()
  const unsetSystemNotificationDateilModal = useCallback(
    () => popupModule.dispatch(setSystemNotificationDetailsModal(undefined)),
    [],
  )

  if (!systemNotificationDateilModal) return null

  const {
    entity: systemNotificationDateil,
    // anchorX,
    // anchorY,
    ...systemNotificationDateilModalProps
  } = systemNotificationDateilModal

  if (!systemNotificationDateil) return null

  const {
    body: { title, notice, images: imagesUrl },
    timestamp,
  } = systemNotificationDateil as SystemNotificationsType

  return (
    <>
      <Modal
        // anchorX={anchorX}
        // anchorY={anchorY}
        placementX="CENTER"
        placementY="MIDDLE"
        display="flex"
        width={500}
        stopPropagation={false}
        onClickAway={unsetSystemNotificationDateilModal}
        onClose={unsetSystemNotificationDateilModal}
        {...systemNotificationDateilModalProps}
      >
        <Grid container flexGrow={1} flexDirection="column" p={20} gap={16}>
          <Grid color="systemNotificationDateilModal.titleColor">{title}</Grid>
          <Grid container gap={20}>
            <Grid color="systemNotificationDateilModal.subtitleColor">{t("系统通知")}</Grid>
            <Grid color="systemNotificationDateilModal.timestampColor">
              {formatSystemNotificationDate(timestamp, "yyyy/MM/dd HH:mm")}
            </Grid>
          </Grid>
          <Grid container gap={20}>
            <Grid width="100%" color="systemNotificationDateilModal.noticeColor" sx={{ wordBreak: "break-all" }}>
              {notice}
            </Grid>
            <Grid maxHeight={500} maxWidth={460} overflow="auto">
              {imagesUrl && (
                <Image height="100%" src={makeFileUrl(imagesUrl)} sx={{ objectFit: "cover", display: "block" }} />
              )}
            </Grid>
          </Grid>
        </Grid>
      </Modal>
    </>
  )
}
