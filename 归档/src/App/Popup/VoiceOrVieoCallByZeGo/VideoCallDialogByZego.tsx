import { useMount, useToggle, useUnmount } from "ahooks"
import { debounce } from "lodash"
import { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Dialog, EntityAvatar } from "~/components"
import defaultFriendImage from "~/components/assets/default-friend-avatar.png"
import { ReactComponent as CameraIcon } from "~/components/assets/icon-camera.svg"
import { ReactComponent as MuteIcon } from "~/components/assets/icon-meeting-mute.svg"
import { User } from "~/entities"
import { useCurrentUser, useFlashToast } from "~/hooks"
import { useDuration } from "~/hooks/useDuration"
import { useZeGo } from "~/hooks/useZeGo"
import { CallRole, NetCallStatus } from "~/proto"
import { ChatType } from "~/services/java/biz-sdk/ZeGoService"
import { callCancel, callHangUp } from "~/services/java/zeGo"
import { session } from "~/session"
import { cleanup, LocalCallType, setShowCallDialog, useAppDispatch, useAppSelector } from "~/store"
import { Box, Grid, Image } from "~/system"
import { makeFileUrl } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { CallActionButton } from "./CallActionButton/CallActionButton"
import { CallActionButtonDiscard } from "./CallActionButton/CallActionButtonDiscard"

export enum ViewType {
  Remote = "Remote",
  Locale = "Locale",
}

export enum ViewLevel {
  Main = "Main",
  Sub = "Sub",
}

export const ViewStyle = {
  [ViewLevel.Sub]: {
    width: 172,
    height: 128,
    zIndex: 1,
    borderRadius: 6,
    top: 16,
    right: 8,
  },
  [ViewLevel.Main]: {
    width: 365,
    height: 526,
    zIndex: 0,
    top: 0,
    right: 0,
    borderRadius: 12,
  },
}
export const VideoCallDialogByZeGo = () => {
  const { t } = useTranslation()
  const phoneCallState = useAppSelector((state) => state.zeGoPhoneCall)
  const flashToast = useFlashToast()

  const [muted, { set: setMuted }] = useToggle(false)
  const [mainView, setMainView] = useState<ViewType>(ViewType.Remote)
  const [cameraEnabled, { set: setCameraEnabled }] = useToggle(true)
  const isFriendCall = phoneCallState.chatType === ChatType.SINGLE_CHAT
  const isAccept = useMemo(() => phoneCallState.callStatus === NetCallStatus.ACCEPT, [phoneCallState.callStatus])
  const closeDialogTimer = useRef<number>()
  const dispatch = useAppDispatch()
  const isInitiator = useMemo(() => phoneCallState.role === CallRole.initiator, [phoneCallState.role])
  const currentUser = useCurrentUser()
  const phoneCallFriend = phoneCallState.receiveUserInfo?.[0]
  const { formatDuration } = useDuration()

  const user = useMemo(
    () => (!isInitiator ? currentUser : (phoneCallFriend as unknown as User)),
    [isInitiator, currentUser, phoneCallFriend],
  )
  const {
    initZeGo,
    remoteViewMapRef,
    localViewRef,
    zeGoLocalStreamRef,
    zeGoInstanceRef: zeGoRef,
  } = useZeGo(LocalCallType.Video)
  const isWaiting = useMemo(
    () => phoneCallState.callStatus === NetCallStatus.WAITING_TO_CONNECT,
    [phoneCallState.callStatus],
  )
  const toggleCameraEnabled = debounce(async () => {
    if (!zeGoLocalStreamRef.current) return

    const res = await zeGoRef.current?.mutePublishStreamVideo(zeGoLocalStreamRef.current, cameraEnabled)

    if (res) {
      setCameraEnabled(!cameraEnabled)
    }
  }, 1000)

  const streamId = useMemo(() => {
    const roomCreateUser = phoneCallState.roomCreateUser

    return currentUser?.id === roomCreateUser ? `${phoneCallState.receiveUserInfo?.[0]?.userUid}` : roomCreateUser
  }, [currentUser?.id, phoneCallState.receiveUserInfo, phoneCallState.roomCreateUser])

  useMount(() => {
    initZeGo(session.userId, session.username)
  })
  useUnmount(() => {
    streamId && zeGoRef.current?.stopPublishingStream(streamId)
    zeGoRef.current?.destroyEngine()
  })

  const remoteVideoSelector = useMemo(() => `remote-video-${streamId}`, [streamId])
  useEffect(() => {
    const dom = document.querySelector(`#remote-video-${streamId}`)

    if (dom && streamId) {
      remoteViewMapRef.current[streamId]?.play(`remote-video-${streamId}`, { objectFit: "cover" })
    }

    if (cameraEnabled) {
      localViewRef.current?.play("local-video", { objectFit: "cover" })
    } else {
      localViewRef.current?.stop()
    }
  })

  const toggleMicrophoneEnabled = () => {
    const muted = !zeGoRef.current?.isMicrophoneMuted()
    zeGoRef.current?.muteMicrophone(muted)
    setMuted(muted)
  }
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
    if (isFriendCall) {
      if (isWaiting) {
        await handleCancelCall()
      } else if (isAccept) {
        handleHangupCall()
      }

      closeDialogTimer.current = window.setTimeout(() => {
        dispatch(setShowCallDialog(false))
        dispatch(cleanup())
      }, 2000)
    }
  }

  const localeStyle = useMemo(() => {
    return mainView === ViewType.Locale ? ViewStyle[ViewLevel.Main] : ViewStyle[ViewLevel.Sub]
  }, [mainView])
  const remoteStyle = useMemo(() => {
    return mainView === ViewType.Remote ? ViewStyle[ViewLevel.Main] : ViewStyle[ViewLevel.Sub]
  }, [mainView])

  const handleChangeMainView = (viewType: ViewType) => {
    setMainView(viewType)
  }

  const onImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.src = defaultFriendImage
  }

  return (
    <Dialog width={365} height={526} placementX="CENTER" placementY="MIDDLE" borderRadius={12} draggable={true}>
      {/*等待背景*/}
      {isWaiting && user ? (
        <Image
          src={user.avatar ? makeFileUrl(user.avatar) : defaultFriendImage}
          sx={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
          onError={onImageError}
        />
      ) : null}
      <Grid position={"relative"} width={365} height={526}>
        <Grid
          sx={{ cursor: "pointer", position: "absolute", opacity: isWaiting ? 0 : 1 }}
          bgcolor={"#000"}
          onClick={() => handleChangeMainView(ViewType.Locale)}
          overflow={"hidden"}
          {...localeStyle}
        >
          <Grid {...localeStyle} id={"local-video"} />
        </Grid>
        <Grid
          overflow={"hidden"}
          sx={{ cursor: "pointer", position: "absolute" }}
          {...remoteStyle}
          onClick={() => handleChangeMainView(ViewType.Remote)}
        >
          <Grid {...remoteStyle} id={remoteVideoSelector} />
        </Grid>

        <Grid container height="100%" flexDirection="column" px={36} pt={18} pb={52}>
          {phoneCallState.role === CallRole.initiator && isWaiting && (
            <Grid container flexWrap="nowrap" gap={12} position={"relative"} zIndex={1}>
              <EntityAvatar entity={user} size={48} border={1} />

              <Grid container flexDirection="column" gap={8} color="voiceCallDialog.mainColor">
                <Box>{user?.nickname}</Box>
                <Box typography="smaller" color={"voiceCallDialog.colorFF60"}>
                  {t("正在等待对方接受邀请")}
                </Box>
              </Grid>
            </Grid>
          )}

          <Box flex={1} />

          <Box
            width="100%"
            textAlign="center"
            mb={36}
            color="#ffffff"
            typography="common"
            position={"relative"}
            zIndex={1}
          >
            <>{formatDuration}</>
          </Box>

          <Grid container gap={34} justifyContent="center" position={"relative"} zIndex={1}>
            <CallActionButton
              enabled={cameraEnabled}
              title={cameraEnabled ? t("关闭摄像") : t("开启摄像")}
              background="#414A54"
              icon={<CameraIcon />}
              onClick={toggleCameraEnabled}
            />
            <>
              <CallActionButton
                enabled={muted}
                title={muted ? t("关闭静音") : t("开启静音")}
                background="#414A54"
                icon={<MuteIcon />}
                onClick={toggleMicrophoneEnabled}
              />
              <CallActionButtonDiscard onClick={handleClickDisCard} />
            </>
          </Grid>
        </Grid>
      </Grid>
    </Dialog>
  )
}
