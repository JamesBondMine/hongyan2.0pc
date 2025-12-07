import "@livekit/components-react"
import { useMount, useToggle, useUnmount } from "ahooks"
import { produce } from "immer"
import _, { cloneDeep } from "lodash"
import { useCallback, useContext, useMemo, useRef } from "react"
import { useTranslation } from "react-i18next"

import { Dialog } from "~/components"
import { ReactComponent as MuteIcon } from "~/components/assets/icon-meeting-mute.svg"
import { useCurrentUser } from "~/hooks"
import { useDuration } from "~/hooks/useDuration"
import { RoomUserUpdateCallBack, useReceiveInfos, useZeGo } from "~/hooks/useZeGo"
import { CallRole, NetCallStatus } from "~/proto"
import { ZeGoContext } from "~/Provider/ZegoProvider"
import { callHangUp } from "~/services/java/zeGo"
import { session } from "~/session"
import { cleanup, LocalCallType, setReceiveUserInfo, setShowCallDialog, useAppDispatch, useAppSelector } from "~/store"
import { Box, Grid } from "~/system"

import { CallActionButton } from "./CallActionButton/CallActionButton"
import { CallActionButtonDiscard } from "./CallActionButton/CallActionButtonDiscard"
import { ParticipantWidget } from "./Participants/ParticipantWidget"

export const GroupAudioCallDialogByZeGo = () => {
  const { t } = useTranslation()
  const dispatch = useAppDispatch()

  const receiveInfos = useReceiveInfos()
  const { setReceiveUserStatusMap } = useContext(ZeGoContext)
  const phoneCallState = useAppSelector((state) => state.zeGoPhoneCall)
  const [muted, { set: setMuted }] = useToggle(false)

  const closeDialogTimer = useRef<number>()

  const isInitiator = useMemo(() => phoneCallState.role === CallRole.initiator, [phoneCallState.role])
  const isWaiting = useMemo(
    () => phoneCallState.callStatus === NetCallStatus.WAITING_TO_CONNECT,
    [phoneCallState.callStatus],
  )

  const { formatDuration } = useDuration()
  const currentUser = useCurrentUser()
  const currentParticipant = useMemo(() => {
    if (!currentUser) return

    return {
      avatar: currentUser.avatar,
      nickname: currentUser.nickname,
      userUid: currentUser.id,
    }
  }, [currentUser])
  const participants = useMemo(() => {
    return currentParticipant && _.uniqBy((phoneCallState.receiveUserInfo || []).concat(currentParticipant), "userUid")
  }, [currentParticipant, phoneCallState.receiveUserInfo])
  const cols = useMemo(() => {
    if (!participants) return

    return participants.length < 2 ? 1 : participants.length <= 4 ? 2 : 3
  }, [participants])
  const roomUserUpdateCallback: RoomUserUpdateCallBack = useCallback(
    (roomId, updateType, userList) => {
      switch (updateType) {
        case "ADD":
          {
            userList.forEach((item) => {
              const { userID } = item
              setReceiveUserStatusMap?.((prev) => {
                return produce(prev, (draft) => {
                  draft[userID] = NetCallStatus.ACCEPT
                })
              })
            })
          }
          break
        case "DELETE":
          {
            let tempReceiveUserInfo = cloneDeep(receiveInfos) || []
            userList.forEach((item) => {
              const { userID } = item
              tempReceiveUserInfo = tempReceiveUserInfo.filter((item) => item.userUid !== userID)

              setReceiveUserStatusMap?.((prev) => {
                return produce(prev, (draft) => {
                  delete draft[userID]
                })
              })
            })
            dispatch(setReceiveUserInfo(tempReceiveUserInfo))
          }

          break
      }
    },
    [dispatch, receiveInfos, setReceiveUserStatusMap],
  )
  const { initZeGo, zeGoInstanceRef: zeGoRef } = useZeGo(LocalCallType.Audio, roomUserUpdateCallback)
  useMount(() => {
    initZeGo(session.userId, session.username)
  })

  useUnmount(() => {
    zeGoRef.current?.destroyEngine()
    phoneCallState?.callId && zeGoRef.current?.logoutRoom(`${phoneCallState.callId}`)
    clearTimeout(closeDialogTimer.current)
  })

  const toggleMicrophoneEnabled = () => {
    const muted = !zeGoRef.current?.isMicrophoneMuted()
    const res = zeGoRef.current?.muteMicrophone(muted)

    if (res) {
      setMuted(muted)
    }
  }

  const handleClickDisCard = async () => {
    phoneCallState?.callId && callHangUp(phoneCallState.callId)

    closeDialogTimer.current = window.setTimeout(() => {
      dispatch(setShowCallDialog(false))
      const tempReceiveUserInfo = cloneDeep(receiveInfos) || []
      dispatch(setReceiveUserInfo(tempReceiveUserInfo.filter((item) => item.userUid !== session.userId)))
      dispatch(cleanup())
    }, 1000)
  }

  return (
    <Dialog width={365} height={526} placementX="CENTER" placementY="MIDDLE" borderRadius={12} draggable>
      <Grid position={"absolute"} border={1} width={50} height={50} id={"remote-video"} sx={{ display: "none" }} />
      <Grid position={"absolute"} border={1} width={50} height={50} id={"local-video"} sx={{ display: "none" }} />
      <Grid container height="100%" flexDirection="column" pt={32} pb={28} bgcolor={"voiceCallDialog.mainBgcolor"}>
        <Grid container flexGrow={1}>
          <Box
            width="100%"
            height="100%"
            display="grid"
            gap={1}
            gridTemplateColumns={`repeat(${cols}, 1fr)`}
            gridTemplateRows={`repeat(${cols}, 1fr)`}
          >
            {participants &&
              participants.map((participant) => (
                <ParticipantWidget key={participant.userUid} participant={participant} />
              ))}
          </Box>
        </Grid>

        <Box width="100%" textAlign="center" my={12} color="#ffffff" typography="common">
          {isInitiator && isWaiting ? t("等待接听") : <>{formatDuration}</>}
        </Box>

        <Grid container px={46} alignItems="center" justifyContent="space-between">
          <CallActionButton
            enabled={!muted}
            title={muted ? t("开启静音") : t("关闭静音")}
            background="#414A54"
            icon={<MuteIcon />}
            onClick={() => toggleMicrophoneEnabled()}
          />
          <CallActionButtonDiscard onClick={handleClickDisCard} />
        </Grid>
      </Grid>
    </Dialog>
  )
}
