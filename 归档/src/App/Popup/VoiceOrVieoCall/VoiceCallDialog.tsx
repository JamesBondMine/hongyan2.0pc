import { AudioTrack, useRemoteParticipant, useTrackToggle } from "@livekit/components-react"
import { EntityId } from "@reduxjs/toolkit"
import { Track } from "livekit-client"
import { Fragment } from "react"
import { useTranslation } from "react-i18next"

import { Avatar, Dialog } from "~/components"
import { ReactComponent as MuteIcon } from "~/components/assets/icon-meeting-mute.svg"
import { CallActionButton, CallActionButtonDiscard } from "~/components/CallActionButton"
import { useDuration } from "~/hooks/useDuration"
import { CallRole, CONVERSATION_TYPE, PhoneCallState } from "~/proto"
import { Box, Grid } from "~/system"

export type VoiceCallDialogProps = {
  avatar: string
  nickname: string
  hash: string
  role: CallRole
  state: PhoneCallState
  targetId: EntityId
}

{
  /* <Grid container flexDirection="column" height="100%">
        <Grid container justifyContent="center" py={5} bgcolor="#353E4A">
          <Box fontSize={14} lineHeight="20px" color="rgba(255,255,255,0.6)">
            {t("通话类型标题", { mode: mode === CallMode.audio ? t("语音") : t("视频") })}
          </Box>
        </Grid>

        <Grid container flexDirection="column" flex={1} px={36} py={18}>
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
      </Grid> */
}

export const VoiceCallDialog = ({ avatar, nickname, hash, role, state, targetId }: VoiceCallDialogProps) => {
  const { t } = useTranslation()
  const remoteParticipant = useRemoteParticipant(String(targetId))
  const { formatDuration } = useDuration()
  const { enabled: microphoneEnabled, toggle: toggleMicrophoneEnabled } = useTrackToggle({
    source: Track.Source.Microphone,
  })

  return (
    <Dialog width={365} height={226} placementX="CENTER" placementY="MIDDLE" borderRadius={12}>
      <Grid container flexDirection="column" height="100%">
        <Grid container justifyContent="center" py={5} bgcolor="voiceCallDialog.headerBgcolor">
          <Box fontSize={14} lineHeight="20px" color="rgba(255,255,255,0.6)">
            {t("通话类型标题", { mode: t("语音") })}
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
                {role === CallRole.initiator && state === PhoneCallState.waiting ? (
                  t("正在等待对方接受邀请")
                ) : (
                  <>{formatDuration}</>
                )}
              </Box>
            </Grid>
          </Grid>

          <Box flex={1} />

          <Grid container gap={34} justifyContent="flex-end">
            <Fragment>
              <CallActionButton
                title={microphoneEnabled ? t("开启静音") : t("关闭静音")}
                background="#414A54"
                icon={<MuteIcon />}
                onClick={() => toggleMicrophoneEnabled()}
              />
              <CallActionButtonDiscard conversationType={CONVERSATION_TYPE.FRIEND} hash={hash} />
            </Fragment>
          </Grid>
        </Grid>

        {remoteParticipant && <AudioTrack hidden source={Track.Source.Microphone} participant={remoteParticipant} />}
      </Grid>
    </Dialog>
  )
}
