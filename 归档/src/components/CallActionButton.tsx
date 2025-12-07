import { useTranslation } from "react-i18next"

import { IconButton } from "~/components"
import { useFlashToast } from "~/hooks"
import { CONVERSATION_TYPE, GroupCallDiscardReason, PhoneCallDiscardReason } from "~/proto"
import { phone } from "~/services"
import { GroupCallAcceptResponse } from "~/services/java/phone-sdk/PhoneService"
import { Box, Grid } from "~/system"

import { ReactComponent as AcceptIcon } from "./assets/icon-meeting-accept.svg"
import { ReactComponent as CancelIcon } from "./assets/icon-meeting-cancel.svg"

export const CallActionButton = ({
  title,
  icon,
  background,
  enabled,
  onClick,
}: {
  title: string
  background: string
  icon: React.ReactNode
  enabled?: boolean
  onClick?: () => void
}) => {
  return (
    <Grid container flexDirection="column" alignItems="center" gap={10}>
      <IconButton
        sx={{
          width: 48,
          height: 48,
          justifyContent: "center",
          borderRadius: "100%",
          background: enabled ? "white" : background,
          "& svg path": {
            fill: enabled ? "#333" : undefined,
          },
        }}
        iconNode={icon}
        onClick={onClick}
      />

      <Box color="common.foreground" typography="common">
        {title}
      </Box>
    </Grid>
  )
}

export const CallActionButtonAccept = ({
  conversationType,
  hash,
  onClick,
  onGroupCallAcceptResponse,
}: {
  conversationType: CONVERSATION_TYPE
  hash: string
  onClick?: () => void
  onGroupCallAcceptResponse?: (groupAcceptResponse: GroupCallAcceptResponse) => void
}) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  return (
    <CallActionButton
      title={t("接听")}
      background="linear-gradient(135deg, #70CE43 0%, #2AC230 100%)"
      icon={<AcceptIcon />}
      onClick={async () => {
        try {
          if (conversationType === CONVERSATION_TYPE.FRIEND) {
            await phone.acceptCall(hash)
          } else {
            const groupCallAcceptResponse = await phone.groupAccept(hash)
            onGroupCallAcceptResponse && onGroupCallAcceptResponse(groupCallAcceptResponse)
          }
        } catch (e) {
          flashToast((e as Error).message)
        }

        onClick && onClick()
      }}
    />
  )
}

export const CallActionButtonDiscard = ({
  conversationType,
  hash,
  onClick,
}: {
  conversationType: CONVERSATION_TYPE
  hash: string
  onClick?: () => void
}) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  return (
    <CallActionButton
      title={t("挂断")}
      background="linear-gradient(135deg, #FF8080 0%, #FF7171 100%)"
      icon={<CancelIcon />}
      onClick={async () => {
        try {
          if (conversationType === CONVERSATION_TYPE.FRIEND) {
            await phone.discardCall(hash, PhoneCallDiscardReason.normal)
          } else {
            await phone.groupDiscard(hash, GroupCallDiscardReason.normal)
          }
        } catch (e) {
          flashToast((e as Error).message)
        }

        onClick && onClick()
      }}
    />
  )
}
