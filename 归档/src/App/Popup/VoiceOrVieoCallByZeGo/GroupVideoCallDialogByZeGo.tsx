import "@livekit/components-react"
import { useMount, useToggle, useUnmount } from "ahooks"
import { produce } from "immer"
import _, { cloneDeep, debounce } from "lodash"
import { useCallback, useContext, useEffect, useMemo, useRef } from "react"
import { useTranslation } from "react-i18next"

import { Dialog } from "~/components"
import defaultFriendImage from "~/components/assets/default-friend-avatar.png"
import { ReactComponent as CameraIcon } from "~/components/assets/icon-camera.svg"
import { ReactComponent as MuteIcon } from "~/components/assets/icon-meeting-mute.svg"
import { useCurrentUser, useFlashToast } from "~/hooks"
import { useDuration } from "~/hooks/useDuration"
import { RoomUserUpdateCallBack, useReceiveInfos, useZeGo } from "~/hooks/useZeGo"
import { CallRole, NetCallStatus } from "~/proto"
import { ZeGoContext } from "~/Provider/ZegoProvider"
import { ReceiveUserInfo } from "~/services/java/biz-sdk/type"
import { callCancel, callHangUp } from "~/services/java/zeGo"
import { session } from "~/session"
import { cleanup, LocalCallType, setReceiveUserInfo, setShowCallDialog, useAppDispatch, useAppSelector } from "~/store"
import { Box, Grid, Image } from "~/system"
import { makeFileUrl } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import LoadingIcon from "./assets/loading.gif"
import { CallActionButton } from "./CallActionButton/CallActionButton"
import { CallActionButtonDiscard } from "./CallActionButton/CallActionButtonDiscard"

const ParticipantWidget = ({
  participant,
  showLoading = true,
}: {
  participant: ReceiveUserInfo
  showLoading?: boolean
}) => {
  const currentUser = useCurrentUser()

  return (
    <Box
      width="100%"
      height={150}
      position="relative"
      borderRadius={2}
      overflow="hidden"
      sx={{ aspectRatio: 1 }}
      maxWidth={365 / 2}
    >
      <Image
        src={participant?.avatar ? makeFileUrl(participant?.avatar) : defaultFriendImage}
        sx={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: 150,
          objectFit: "cover",
        }}
      />
      {
        // TODO 根据加入房间的状态切换
        participant.userUid !== currentUser?.id ? (
          <Grid
            sx={{
              zIndex: 2,
              position: "absolute",
              left: "50%",
              top: "50%",
              transform: "translate(-50%,-50%)",
              textAlign: "center",
            }}
          >
            <Grid fontSize={16} color={"#FFF"}>
              {participant.nickname}
            </Grid>
            {showLoading ? (
              <Grid>
                <Image src={LoadingIcon} width={20} height={20} />
              </Grid>
            ) : null}
          </Grid>
        ) : null
      }
    </Box>
  )
}

export const GroupVideoCallDialogByZeGo = () => {
  const { t } = useTranslation()
  const phoneCallState = useAppSelector((state) => state.zeGoPhoneCall)
  const [cameraEnabled, { set: setCameraEnabled }] = useToggle(true)
  const [muted, { set: setMuted }] = useToggle(false)
  const closeDialogTimer = useRef<number>()
  const dispatch = useAppDispatch()

  const isAccept = useMemo(() => phoneCallState.callStatus === NetCallStatus.ACCEPT, [phoneCallState.callStatus])
  const isInitiator = useMemo(() => phoneCallState.role === CallRole.initiator, [phoneCallState.role])
  const isWaiting = useMemo(
    () => phoneCallState.callStatus === NetCallStatus.WAITING_TO_CONNECT,
    [phoneCallState.callStatus],
  )

  const currentUser = useCurrentUser()

  const participants = useMemo(() => {
    return _.uniqBy(phoneCallState.receiveUserInfo || [], "userUid")
  }, [phoneCallState.receiveUserInfo])
  const cols = useMemo(() => (participants.length < 2 ? 1 : participants.length <= 4 ? 2 : 3), [participants])
  const remoteStreamIdRef = useRef<string>()
  const receiveInfos = useReceiveInfos()
  const { setReceiveUserStatusMap, receiveUserStatusMap } = useContext(ZeGoContext)
  const { formatDuration } = useDuration()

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
              remoteStreamIdRef.current = undefined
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
      // 其他用户进出房间的通知
    },
    [dispatch, receiveInfos, setReceiveUserStatusMap],
  )

  const {
    initZeGo,
    remoteViewMapRef,
    localViewRef,
    zeGoLocalStreamRef,
    cameraStatusMapRef,
    zeGoInstanceRef: zeGoRef,
  } = useZeGo(LocalCallType.Video, roomUserUpdateCallback)

  useUnmount(() => {
    zeGoRef.current?.destroyEngine()
    phoneCallState?.callId && zeGoRef.current?.logoutRoom(`${phoneCallState.callId}`)
    clearTimeout(closeDialogTimer.current)
  })

  useEffect(() => {
    participants.forEach((item) => {
      if (item.userUid !== currentUser?.id) {
        const dom = document.querySelector(`#remote-video-${item.userUid}`)

        if (dom) {
          remoteViewMapRef.current[item.userUid]?.play(`remote-video-${item.userUid}`, { objectFit: "cover" })
        }
      }
    })

    if (cameraEnabled) {
      localViewRef.current?.play("local-video", { objectFit: "cover" })
    } else {
      localViewRef.current?.stop()
    }
  })

  useMount(() => {
    initZeGo(session.userId, session.username)
  })
  const flashToast = useFlashToast()

  const toggleMicrophoneEnabled = () => {
    const muted = !zeGoRef.current?.isMicrophoneMuted()
    const res = zeGoRef.current?.muteMicrophone(muted)

    if (res) {
      setMuted(muted)
    }
  }

  const toggleCameraEnabled = debounce(async () => {
    if (!zeGoLocalStreamRef.current) return

    const res = await zeGoRef.current?.mutePublishStreamVideo(zeGoLocalStreamRef.current, cameraEnabled)

    if (res) {
      setCameraEnabled(!cameraEnabled)
    }
  }, 1000)
  const handleCancelCall = async () => {
    try {
      phoneCallState?.callId && (await callCancel(phoneCallState.callId))
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }
  const handleHangupCall = () => {
    phoneCallState?.callId && callHangUp(phoneCallState.callId)
  }
  const handleClickDisCard = async () => {
    handleHangupCall()
    // TODO 直接调用handleHangupCall 不知有什么影响
    // if (isWaiting) {
    //   await handleCancelCall()
    // } else if (isAccept) {
    //   handleHangupCall()
    // }

    closeDialogTimer.current = window.setTimeout(() => {
      dispatch(setShowCallDialog(false))
      zeGoRef.current?.logoutRoom(phoneCallState.roomId)
      dispatch(cleanup())
    }, 2000)
  }

  const maxWidth = 365 / 2

  return (
    <Dialog width={365} height={526} placementX="CENTER" placementY="MIDDLE" borderRadius={12} draggable>
      <Grid container height="100%" flexDirection="column" pt={32} pb={28} bgcolor={"voiceCallDialog.mainBgcolor"}>
        <Grid container flex={1}>
          <Box
            width="100%"
            height="100%"
            display="grid"
            gap={1}
            gridTemplateColumns={`repeat(${cols}, 1fr)`}
            gridTemplateRows={`repeat(${cols}, 1fr)`}
            alignContent="center"
            justifyItems="center"
          >
            {participants.map((participant) => (
              <>
                {participant.userUid === currentUser?.id ? (
                  cameraEnabled ? (
                    <Grid key={participant.userUid} width="100%" height={150} maxWidth={maxWidth} id={"local-video"} />
                  ) : (
                    <ParticipantWidget key={participant.userUid} participant={participant} showLoading={false} />
                  )
                ) : (
                  <>
                    {receiveUserStatusMap[participant.userUid] === NetCallStatus.ACCEPT &&
                      (cameraStatusMapRef.current?.[participant.userUid] == "OPEN" ? (
                        <Grid
                          key={participant.userUid}
                          width="100%"
                          maxWidth={maxWidth}
                          height={150}
                          id={`remote-video-${participant.userUid}`}
                        />
                      ) : (
                        <ParticipantWidget key={participant.userUid} participant={participant} showLoading={false} />
                      ))}
                    {receiveUserStatusMap[participant.userUid] === NetCallStatus.WAITING_TO_CONNECT && (
                      <ParticipantWidget key={participant.userUid} participant={participant} />
                    )}
                  </>
                )}
              </>
            ))}
          </Box>
        </Grid>

        <Box width="100%" textAlign="center" my={12} color="#ffffff" typography="common">
          {isInitiator && isWaiting ? t("等待接听") : <>{formatDuration}</>}
        </Box>

        <Grid container px={46} alignItems="center" justifyContent="space-between">
          <CallActionButton
            enabled={cameraEnabled}
            title={cameraEnabled ? t("关闭摄像") : t("开启摄像")}
            background="#414A54"
            icon={<CameraIcon />}
            onClick={toggleCameraEnabled}
          />

          <CallActionButton
            enabled={muted}
            title={muted ? t("关闭静音") : t("开启静音")}
            background="#414A54"
            icon={<MuteIcon />}
            onClick={toggleMicrophoneEnabled}
          />
          <CallActionButtonDiscard onClick={handleClickDisCard} />
        </Grid>
      </Grid>
    </Dialog>
  )
}
