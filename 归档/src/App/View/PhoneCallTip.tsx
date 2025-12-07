import { useToggle } from "ahooks"
import { debounce } from "lodash"
import { useContext, useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"

import { Avatar, Button } from "~/components"
import { useGroupCallInfo } from "~/hooks/useZeGo"
import { CONVERSATION_TYPE, NetCallStatus } from "~/proto"
import { ConversationContext } from "~/Provider/ConversationProvider"
import { ZeGoContext } from "~/Provider/ZegoProvider"
import { groupJoin } from "~/services/java/zeGo"
import {
  LocalCallType,
  setCallStatus,
  setCallType,
  setReceiveUserInfo,
  setRoomId,
  setShowCallDialog,
  setToken,
  useAppDispatch,
} from "~/store"
import { Grid } from "~/system"
import { makeFileUrl } from "~/utils"

import { ReactComponent as ExpandIcon } from "./assets/icon-expand.svg"
import { ReactComponent as PhoneCallIcon } from "./assets/icon-phone-call.svg"

// 群聊通话状态提示
export const GroupPhoneCallTip = () => {
  const [detailVisible, { set: setDetailVisible }] = useToggle(false)
  const { updateGroupCallInfo } = useGroupCallInfo()
  const { groupNetCallInfo: netCallInfo } = useContext(ZeGoContext)
  const { currentConversation } = useContext(ConversationContext)
  const dispatch = useAppDispatch()

  const isGroupChat = useMemo(() => {
    return currentConversation?.type === CONVERSATION_TYPE.GROUP
  }, [currentConversation])

  useEffect(() => {
    if (isGroupChat && currentConversation?.targetId) {
      updateGroupCallInfo(currentConversation.targetId)
    }
  }, [currentConversation?.targetId])
  const { t } = useTranslation()

  const roomUserList = useMemo(() => {
    return netCallInfo?.receiveUserInfo || []
  }, [netCallInfo])
  //加入会议
  const handleJoinPhoneCall = debounce(async () => {
    if (netCallInfo?.callId) {
      const res = await groupJoin(netCallInfo.callId)

      if (res) {
        dispatch(setCallType(netCallInfo.callType))
        dispatch(setToken(res.token))
        dispatch(setReceiveUserInfo(res?.receiveUserInfo))
        dispatch(setShowCallDialog(true))
        dispatch(setRoomId(res.roomId))
        dispatch(setCallStatus(NetCallStatus.ACCEPT))
      }
    }
  }, 500)

  const toggleDetail = () => {
    setDetailVisible(!detailVisible)
  }

  const mode = useMemo(() => {
    return netCallInfo?.callType === LocalCallType.Audio ? t("语音") : t("视频")
  }, [netCallInfo?.callType])

  return roomUserList.length ? (
    <Grid bgcolor={"#fff"} p={16} m={16} borderRadius={12}>
      <Grid container justifyContent={"space-between"} alignItems={"center"}>
        <Grid container justifyContent={"space-between"} alignItems={"center"} gap={10}>
          <PhoneCallIcon />
          <Grid fontSize={16}>
            {t("群聊正在进行语音或视频通话提示", {
              count: netCallInfo?.receiveUserInfo?.length,
              callType: t("通话类型标题", { mode }),
            })}
          </Grid>
        </Grid>
        <Grid sx={{ cursor: "pointer" }} onClick={toggleDetail}>
          <ExpandIcon />
        </Grid>
      </Grid>
      {detailVisible ? (
        <Grid mt={15}>
          <Grid container justifyContent={"space-between"} alignItems={"center"}>
            <Grid container gap={10}>
              {roomUserList.map((item) => {
                return <Avatar src={makeFileUrl(item.avatar)} key={item.userUid} size={36} />
              })}
            </Grid>
            <Grid>
              <Button color="PRIMARY" onClick={handleJoinPhoneCall}>
                {t("加入")}
              </Button>
            </Grid>
          </Grid>
        </Grid>
      ) : null}
    </Grid>
  ) : null
}
