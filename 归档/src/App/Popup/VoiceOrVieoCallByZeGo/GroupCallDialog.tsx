import {
  AudioTrack,
  VideoTrack,
  useLocalParticipant,
  useRemoteParticipant,
  useTrackToggle,
} from "@livekit/components-react"
import { EntityId } from "@reduxjs/toolkit"
import { Track } from "livekit-client"
import { Fragment, useMemo } from "react"
import { useTranslation } from "react-i18next"

import { CallActionButton, CallActionButtonDiscard, Dialog } from "~/components"
import { ReactComponent as CameraIcon } from "~/components/assets/icon-camera.svg"
import { ReactComponent as MuteIcon } from "~/components/assets/icon-meeting-mute.svg"
import { useCurrentUser, useGetUserById } from "~/hooks"
import { useDuration } from "~/hooks/useDuration"
import { CONVERSATION_TYPE, CallMode, CallRole, GroupCallParticipant, GroupCallStage } from "~/proto"
import { Box, Grid, Image } from "~/system"

const ParticipantWidget = ({ id, mode }: { id?: EntityId; mode: CallMode }) => {
  const localParticipant = useLocalParticipant().localParticipant
  const remoteParticipant = useRemoteParticipant(String(id))
  const user = useGetUserById(id as EntityId)
  const currentUser = useCurrentUser()
  const local = user?.id === currentUser?.id
  const participant = useMemo(
    () => (local ? localParticipant : remoteParticipant),
    [local, localParticipant, remoteParticipant],
  )

  return (
    <Box width="100%" height="100%" position="relative" borderRadius={2} overflow="hidden" sx={{ aspectRatio: 1 }}>
      <Image
        src={user?.avatar}
        sx={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: -1,
          objectFit: "cover",
        }}
      />

      {participant && (
        <Fragment>
          {mode === CallMode.video && (
            <VideoTrack
              source={Track.Source.Camera}
              participant={participant}
              style={{
                position: "absolute",
                width: "100%",
                height: "100%",
                inset: 0,
                objectFit: "contain",
              }}
            />
          )}
          {!local && <AudioTrack hidden source={Track.Source.Microphone} participant={participant} />}
        </Fragment>
      )}
    </Box>
  )
}

export type GroupCallDialogProps = {
  role: CallRole
  mode: CallMode
  hash: string
  stage?: GroupCallStage
  participants: GroupCallParticipant[]
  onClose: () => void
}

export const GroupCallDialog = ({ mode, role, hash, stage, participants, onClose }: GroupCallDialogProps) => {
  const { t } = useTranslation()
  const { formatDuration } = useDuration()

  const { enabled: microphoneEnabled, toggle: toggleMicrophoneEnabled } = useTrackToggle({
    source: Track.Source.Microphone,
  })
  const { enabled: cameraEnabled, toggle: toggleCameraEnabled } = useTrackToggle({
    source: Track.Source.Camera,
  })

  const cols = participants.length <= 2 ? 1 : participants.length <= 4 ? 2 : 3

  return (
    <Dialog width={365} height={526} placementX="CENTER" placementY="MIDDLE" borderRadius={12}>
      <Grid container height="100%" flexDirection="column" pt={32} pb={28} bgcolor={"voiceCallDialog.mainBgcolor"}>
        <Grid container flex={1}>
          <Box width="100%" height="100%" display="grid" gap={1} gridTemplateColumns={`repeat(${cols}, 1fr)`}>
            {participants.map((participant) => (
              <ParticipantWidget key={participant.id} id={participant.id} mode={mode} />
            ))}
          </Box>
        </Grid>

        <Box width="100%" textAlign="center" my={12} color="#ffffff" typography="common">
          {role === CallRole.initiator && stage === GroupCallStage.calling ? t("等待接听") : <>{formatDuration}</>}
        </Box>

        <Grid container px={46} alignItems="center" justifyContent="space-between">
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
          <CallActionButtonDiscard hash={hash} conversationType={CONVERSATION_TYPE.GROUP} onClick={onClose} />
        </Grid>
      </Grid>
    </Dialog>
  )
}
