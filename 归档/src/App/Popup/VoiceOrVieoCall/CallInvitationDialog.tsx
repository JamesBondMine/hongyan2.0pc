import { useTranslation } from "react-i18next"

import { Avatar, Dialog } from "~/components"
import { CallActionButtonAccept, CallActionButtonDiscard } from "~/components/CallActionButton"
import { CONVERSATION_TYPE, CallMode, RtcConnection } from "~/proto"
import { GroupCallAcceptResponse } from "~/services/java/phone-sdk/PhoneService"
import { Box, Grid } from "~/system"

export type CallInvitationDialogProps = {
  conversationType: CONVERSATION_TYPE
  mode: CallMode
  hash: string
  avatar: string
  nickname: string
  onClose: (connection?: RtcConnection) => void
  onGroupCallAcceptResponse?: (groupAcceptResponse: GroupCallAcceptResponse) => void
}

export const CallInvitationDialog = ({
  conversationType,
  mode,
  hash,
  avatar,
  nickname,
  onClose,
  onGroupCallAcceptResponse,
}: CallInvitationDialogProps) => {
  const { t } = useTranslation()

  return (
    <Dialog width={365} height={226} placementX="CENTER" placementY="MIDDLE" borderRadius={12}>
      <Grid container flexDirection="column" height="100%">
        <Grid container justifyContent="center" py={5} bgcolor="voiceCallDialog.headerBgcolor">
          <Box fontSize={14} lineHeight="20px" color="rgba(255,255,255,0.6)">
            {t("通话类型标题", { mode: mode === CallMode.audio ? t("语音") : t("视频") })}
          </Box>
        </Grid>

        <Grid container flexDirection="column" flex={1} px={36} py={18} bgcolor={"voiceCallDialog.mainBgcolor"}>
          <Grid container gap={12}>
            <Avatar src={avatar} size={48} />

            <Grid container flexDirection="column" flex={1} gap={8}>
              <Box fontSize={16} color="white" fontWeight={600}>
                {nickname}
              </Box>

              <Box fontSize={14} fontWeight={400} color="rgba(255,255,255,0.6)">
                {t("邀请你通话", {
                  mode: mode === CallMode.audio ? t("语音").toLocaleLowerCase() : t("视频").toLocaleLowerCase(),
                })}
              </Box>
            </Grid>
          </Grid>

          <Box flex={1} />

          <Grid container width="100%" gap={34} justifyContent="flex-end">
            <CallActionButtonDiscard conversationType={conversationType} hash={hash} onClick={() => onClose()} />
            <CallActionButtonAccept
              conversationType={conversationType}
              hash={hash}
              onClick={() => onClose()}
              onGroupCallAcceptResponse={onGroupCallAcceptResponse}
            />
          </Grid>
        </Grid>
      </Grid>
    </Dialog>
  )
}
