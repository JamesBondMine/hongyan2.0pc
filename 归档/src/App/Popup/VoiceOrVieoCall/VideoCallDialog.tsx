import {
  AudioTrack,
  useLocalParticipant,
  useRemoteParticipant,
  useTrackToggle,
  VideoTrack,
} from "@livekit/components-react"
import { EntityId } from "@reduxjs/toolkit"
import { Track } from "livekit-client"
import { Fragment } from "react"
import { useTranslation } from "react-i18next"

import { Avatar, CallActionButton, CallActionButtonDiscard, Dialog } from "~/components"
import { ReactComponent as CameraIcon } from "~/components/assets/icon-camera.svg"
import { ReactComponent as MuteIcon } from "~/components/assets/icon-meeting-mute.svg"
import { useDuration } from "~/hooks/useDuration"
import { CallRole, CONVERSATION_TYPE, PhoneCallState } from "~/proto"
import { Box, Grid, Image } from "~/system"

export type VideoCallDialogProps = {
  avatar: string
  nickname: string
  hash: string
  role: CallRole
  state: PhoneCallState
  targetId: EntityId
}

export const VideoCallDialog = ({ avatar, nickname, hash, role, state, targetId }: VideoCallDialogProps) => {
  const { t } = useTranslation()
  const localParticipant = useLocalParticipant()
  const remoteParticipant = useRemoteParticipant(String(targetId))

  const { enabled: microphoneEnabled, toggle: toggleMicrophoneEnabled } = useTrackToggle({
    source: Track.Source.Microphone,
  })
  const { enabled: cameraEnabled, toggle: toggleCameraEnabled } = useTrackToggle({
    source: Track.Source.Camera,
  })

  const { formatDuration } = useDuration()

  return (
    <Dialog width={365} height={526} placementX="CENTER" placementY="MIDDLE" borderRadius={12}>
      <Grid container height="100%" flexDirection="column" px={36} pt={18} pb={52}>
        {role === CallRole.initiator && state === PhoneCallState.waiting && (
          <Grid container flexWrap="nowrap" gap={12}>
            <Avatar src={avatar} size={48} border={1} />

            <Grid container flexDirection="column" gap={8} color="voiceCallDialog.mainColor">
              <Box>{nickname}</Box>
              <Box typography="smaller" color={"voiceCallDialog.colorFF60"}>
                {t("正在等待对方接受邀请")}
              </Box>
            </Grid>
          </Grid>
        )}

        {remoteParticipant && (
          <Fragment>
            <VideoTrack
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                zIndex: -1,
                objectFit: "cover",
              }}
              source={Track.Source.Camera}
              participant={remoteParticipant}
            />
            <AudioTrack hidden source={Track.Source.Microphone} participant={remoteParticipant} />
          </Fragment>
        )}

        <Image
          src={avatar}
          sx={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            zIndex: -2,
            objectFit: "cover",
          }}
        />
        <VideoTrack
          style={{
            position: "absolute",
            top: 12,
            right: 10,
            width: 128,
            height: 128,
            borderRadius: 6,
            objectFit: "contain",
            overflow: "hidden",
          }}
          source={Track.Source.Camera}
          participant={localParticipant.localParticipant}
        />

        <Box flex={1} />

        <Box width="100%" textAlign="center" mb={36} color="#ffffff" typography="common">
          <>{formatDuration}</>
        </Box>

        <Grid container gap={34} justifyContent="center">
          <CallActionButton
            enabled={cameraEnabled}
            title={cameraEnabled ? t("关闭摄像") : t("开启摄像")}
            background="#414A54"
            icon={<CameraIcon />}
            onClick={() => toggleCameraEnabled()}
          />

          <CallActionButton
            enabled={!microphoneEnabled}
            title={microphoneEnabled ? t("开启静音") : t("关闭静音")}
            background="#414A54"
            icon={<MuteIcon />}
            onClick={() => toggleMicrophoneEnabled()}
          />

          <CallActionButtonDiscard conversationType={CONVERSATION_TYPE.FRIEND} hash={hash} />
        </Grid>
      </Grid>
    </Dialog>
  )
}
