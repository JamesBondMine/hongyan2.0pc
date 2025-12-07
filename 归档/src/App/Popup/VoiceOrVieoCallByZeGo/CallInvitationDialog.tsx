import { useMount, useUnmount } from "ahooks"
import { useContext, useMemo } from "react"
import { useTranslation } from "react-i18next"

import { Avatar, Dialog } from "~/components"
import { useGetUser, useGetUserById, useGetUserDisplayName } from "~/hooks"
import { NetCallStatus } from "~/proto"
import { ZeGoContext } from "~/Provider/ZegoProvider"
import { callAccept, callReject, getCallInfo } from "~/services/java/zeGo"
import { getUserById } from "~/StateManager"
import {
  LocalCallType,
  setCallStatus,
  setReceiveUserInfo,
  setRoomId,
  setShowCallDialog,
  setShowInvitationDialog,
  setToken,
  useAppDispatch,
  useAppSelector,
} from "~/store"
import { Box, Grid } from "~/system"

import { CallActionButtonAccept } from "./CallActionButton/CallActionButtonAccept"
import { CallActionButtonDiscard } from "./CallActionButton/CallActionButtonDiscard"

export const CallInvitationDialog = () => {
  const { t } = useTranslation()
  const { startRing, stopRing } = useContext(ZeGoContext)
  const phoneCallState = useAppSelector((state) => state.zeGoPhoneCall)
  const callType = phoneCallState.callType
  const isAudio = useMemo(() => callType === LocalCallType.Audio, [callType])
  const callId = useMemo(() => phoneCallState.callId, [phoneCallState.callId])
  const roomCreateUser = phoneCallState.roomCreateUser
  // const getUser = useGetUser()
  // const targetUser = getUserById(String(roomCreateUser))
  const targetUser = useGetUserById(roomCreateUser)
  const getUserDisplayName = useGetUserDisplayName()
  const dispatch = useAppDispatch()

  useMount(() => {
    startRing?.()
  })
  useUnmount(() => {
    stopRing?.()
  })
  const handleAcceptCall = async () => {
    try {
      if (callId) {
        await callAccept(callId)
        stopRing?.()
        const res = await getCallInfo(callId)

        if (res) {
          const { receiveUserInfo, roomId, token } = res
          dispatch(setReceiveUserInfo(receiveUserInfo))
          dispatch(setToken(token))
          dispatch(setRoomId(roomId))
          dispatch(setCallStatus(NetCallStatus.ACCEPT))
          dispatch(setShowCallDialog(true))
          dispatch(setShowInvitationDialog(false))
        }
      }
    } catch (e) {
      console.log(e, "e")
      /* empty */
    }
  }
  const handleRejectCall = async () => {
    if (callId) {
      stopRing?.()
      await callReject(callId)
      dispatch(setShowInvitationDialog(false))
    }
  }

  return (
    <Dialog width={365} height={226} placementX="CENTER" placementY="MIDDLE" borderRadius={12} draggable>
      <Grid container flexDirection="column" height="100%">
        <Grid container justifyContent="center" py={5} bgcolor="voiceCallDialog.headerBgcolor">
          <Box fontSize={14} lineHeight="20px" color="rgba(255,255,255,0.6)">
            {t("通话类型标题", { mode: isAudio ? t("语音") : t("视频") })}
          </Box>
        </Grid>

        <Grid container flexDirection="column" flex={1} px={36} py={18} bgcolor={"voiceCallDialog.mainBgcolor"}>
          <Grid container gap={12}>
            <Avatar src={targetUser?.avatar} size={48} />

            <Grid container flexDirection="column" flex={1} gap={8}>
              <Box fontSize={16} color="white" fontWeight={600}>
                {getUserDisplayName(targetUser)}
              </Box>

              <Box fontSize={14} fontWeight={400} color="rgba(255,255,255,0.6)">
                {t("邀请你通话", {
                  mode: isAudio ? t("语音").toLocaleLowerCase() : t("视频").toLocaleLowerCase(),
                })}
              </Box>
            </Grid>
          </Grid>
          <Box flex={1} />
          <Grid container width="100%" gap={34} justifyContent="flex-end">
            {/* 拒绝邀请 取消通话*/}
            <CallActionButtonDiscard onClick={handleRejectCall} />
            {/*接受邀请 开始通话*/}
            <CallActionButtonAccept onClick={handleAcceptCall} />
          </Grid>
        </Grid>
      </Grid>
    </Dialog>
  )
}
