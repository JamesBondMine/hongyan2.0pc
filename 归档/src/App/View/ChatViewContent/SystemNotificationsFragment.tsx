import { useMemo } from "react"

import { SystemNotificationsType } from "~/entities"
import { setSystemNotificationDetailsModal, popupModule } from "~/StateManager"
// import { messagesSlice, useAppDispatch } from "~/store"
import { Grid, Image, TruncatedText } from "~/system"
import { makeFileUrl, formatSystemNotificationDate } from "~/utils"

type TSystemNotificationsFragmentProps = {
  message: SystemNotificationsType
  // TODO: 未来可能需要
  // onContextMenu: OnContextMenuType
}

export const SystemNotificationsFragment: React.FC<TSystemNotificationsFragmentProps> = ({ message }) => {
  const {
    body: { images: imageUrl, notice, title },
    timestamp,
    id,
  } = useMemo(() => message, [message])
  // const dispatch = useAppDispatch()
  const onSetSystemNotificationDetailsModal = () => popupModule.dispatch(setSystemNotificationDetailsModal(id))
  // dispatch(messagesSlice.actions.setSystemNotificationDetailsModal({ id }))

  return (
    <>
      <Grid
        container
        px={12}
        py={9}
        gap={10}
        borderRadius={4}
        flexDirection="column"
        bgcolor="systemNotificationsFragment.backgroundColor"
        onClick={onSetSystemNotificationDetailsModal}
        sx={{ cursor: "pointer" }}
        width={343}
        height={imageUrl ? 320 : undefined}
      >
        <TruncatedText color="systemNotificationsFragment.titleColor">{title}</TruncatedText>
        <TruncatedText color="systemNotificationsFragment.noticeColor">{notice}</TruncatedText>
        {imageUrl && <Image src={makeFileUrl(imageUrl)} sx={{ objectFit: "cover", maxWidth: 280, maxHeight: 200 }} />}
        {imageUrl && (
          <Grid color="systemNotificationsFragment.timestampColor">{formatSystemNotificationDate(timestamp)}</Grid>
        )}
      </Grid>
    </>
  )
}
