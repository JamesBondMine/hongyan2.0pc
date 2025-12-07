import { useMount, useToggle, useUnmount } from "ahooks"
import { memo, useCallback, useEffect, useMemo, useRef } from "react"
import { useTranslation } from "react-i18next"

import { Dialog, EntityAvatar } from "~/components"
import { ReactComponent as MuteIcon } from "~/components/assets/icon-meeting-mute.svg"
import { useCurrentUser, useFlashToast, useGetUser, useGetUserById, useGetUserDisplayName } from "~/hooks"
import { useDuration } from "~/hooks/useDuration"
import { useZeGo } from "~/hooks/useZeGo"
import { CallRole, NetCallStatus } from "~/proto"
import { ChatType } from "~/services/java/biz-sdk/ZeGoService"
import { callCancel, callHangUp } from "~/services/java/zeGo"
import { session } from "~/session"
import { cleanup, LocalCallType, setShowCallDialog, useAppDispatch, useAppSelector } from "~/store"
import { Box, Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

import { CallActionButton } from "./CallActionButton/CallActionButton"
import { CallActionButtonDiscard } from "./CallActionButton/CallActionButtonDiscard"

export const VoiceCallDialogByZego = memo(() => {
  const { t } = useTranslation()
  const currentUser = useCurrentUser()
  const flashToast = useFlashToast()
  const { formatDuration } = useDuration()

  const phoneCallState = useAppSelector((state) => state.zeGoPhoneCall)
  const roomCreateUser = phoneCallState.roomCreateUser
  const getUser = useGetUser()
  // const targetUser = getUserById(String(roomCreateUser))
  const targetUser = useGetUserById(roomCreateUser)
  const getUserDisplayName = useGetUserDisplayName()
  const dispatch = useAppDispatch()
  const isWaiting = useMemo(
    () => phoneCallState.callStatus === NetCallStatus.WAITING_TO_CONNECT,
    [phoneCallState.callStatus],
  )

  const isInitiator = useMemo(() => phoneCallState.role === CallRole.initiator, [phoneCallState.role])
  const [muted, { set: setMuted }] = useToggle(false)
  const { initZeGo, zeGoInstanceRef: zeGoRef } = useZeGo(LocalCallType.Audio)

  const isAccept = useMemo(() => phoneCallState.callStatus === NetCallStatus.ACCEPT, [phoneCallState.callStatus])
  const isFriendCall = phoneCallState.chatType === ChatType.SINGLE_CHAT

  const closeDialogTimer = useRef<number>()
  const user = useMemo(
    () => (isInitiator ? currentUser : getUser(phoneCallState.roomCreateUser)),
    [isInitiator, currentUser, phoneCallState.roomCreateUser],
  )

  useMount(() => {
    initZeGo(session.userId, session.username)
  })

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
  useEffect(() => {
    zeGoRef.current && setMuted(zeGoRef.current.isMicrophoneMuted())
  }, [])

  const toggleMicrophoneEnabled = useCallback(() => {
    const muted = !zeGoRef.current?.isMicrophoneMuted()
    const res = zeGoRef.current?.muteMicrophone(muted)

    if (res) {
      setMuted(muted)
    }
  }, [setMuted, zeGoRef])
  const renderCurrentStatusLabelByCallStatus = () => {
    switch (phoneCallState.callStatus) {
      case NetCallStatus.REJECT:
        return isInitiator ? t("已拒绝") : t("对方已拒绝")
      case NetCallStatus.DROPPED_CALL:
        return t("通话已中断")
      case NetCallStatus.TIMEOUT_NO_REPLY:
        return isInitiator ? t("超时未应答") : t("对方未应答")
      case NetCallStatus.CANCELED:
        return isInitiator ? t("已取消") : t("对方已取消")
      case NetCallStatus.HANGUP:
        return t("通话已结束")
      default:
        return ""
    }
  }

  const streamId = useMemo(() => {
    const roomCreateUser = phoneCallState.roomCreateUser

    return currentUser?.id === roomCreateUser ? `${phoneCallState.receiveUserInfo?.[0]?.userUid}` : roomCreateUser
  }, [currentUser?.id, phoneCallState.receiveUserInfo, phoneCallState.roomCreateUser])

  useUnmount(() => {
    streamId && zeGoRef.current?.stopPublishingStream(streamId)
    zeGoRef.current?.destroyEngine()
    phoneCallState?.callId && zeGoRef.current?.logoutRoom(`${phoneCallState.callId}`)
    clearTimeout(closeDialogTimer.current)
  })

  const handleClickDisCard = async () => {
    if (isFriendCall) {
      if (isWaiting) {
        await handleCancelCall()
      } else if (isAccept) {
        handleHangupCall()
      }

      dispatch(setShowCallDialog(false))
      dispatch(cleanup())
      // zeGoRef.current?.destroyEngine()
      // TODO ？ 为什么这么写？
      // closeDialogTimer.current = window.setTimeout(() => {
      //   console.log("12333")

      // }, 2000)
    }
  }

  const statusText = renderCurrentStatusLabelByCallStatus()

  return (
    <Dialog width={365} height={226} placementX="CENTER" placementY="MIDDLE" borderRadius={12} draggable>
      <Grid border={1} width={50} height={50} id={"remote-video"} sx={{ display: "none" }} />
      <Grid border={1} width={50} height={50} id={"local-video"} sx={{ display: "none" }} />
      <Grid container flexDirection="column" height="100%">
        <Grid container justifyContent="center" py={5} bgcolor="voiceCallDialog.headerBgcolor">
          <Box fontSize={14} lineHeight="20px" color="rgba(255,255,255,0.6)">
            {t("通话类型标题", { mode: t("语音") })}
          </Box>
        </Grid>
        <Grid container flexDirection="column" flex={1} px={36} py={18} bgcolor={"voiceCallDialog.mainBgcolor"}>
          <Grid container gap={12}>
            <EntityAvatar entity={user} size={48} />
            <Grid container flexDirection="column" flex={1} gap={8}>
              <Box fontSize={16} color="white" fontWeight={600}>
                {getUserDisplayName(targetUser)}
              </Box>

              <Box fontSize={14} fontWeight={400} color="rgba(255,255,255,0.6)">
                {isWaiting ? t("正在等待对方接受邀请") : <>{formatDuration}</>}
              </Box>
            </Grid>
          </Grid>

          <Box flex={1} />

          <Grid container gap={34} justifyContent="flex-end">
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
        {statusText ? (
          <Grid
            container
            bgcolor={"voiceCallDialog.bottomBgcolor"}
            px={24}
            height={32}
            alignItems={"center"}
            color={"voiceCallDialog.bottomColor"}
            typography={"voiceCallDialog.bottom"}
          >
            {statusText}
          </Grid>
        ) : null}
      </Grid>
    </Dialog>
  )
})
