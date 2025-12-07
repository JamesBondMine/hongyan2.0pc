import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { Message, MessageDirectionType } from "~/entities"
import { useMultipleSelectVisible } from "~/hooks"
import { NetCallStatus } from "~/proto"
import { NetCallMessage } from "~/proto/im_message"
import { session } from "~/session"
import { LocalCallType } from "~/store"
import { Grid } from "~/system"
import { chatMessageContentGridProps, formatGeneralTimeDuration } from "~/utils"
import { OnContextMenuType } from "~/utils/types"

import { ReactComponent as IncomingVideoIcon } from "./assets/incoming-video-icon.svg"
import { ReactComponent as IncomingVoiceIcon } from "./assets/incoming-voice-icon.svg"
import { ReactComponent as OutGoingVideoIcon } from "./assets/outgoing-video-icon.svg"
import { ReactComponent as OutGoingVoiceIcon } from "./assets/outgoing-voice-icon.svg"

type NetCallMessageFragmentType = {
  message: Message
  direction: MessageDirectionType
  onContextMenu: OnContextMenuType
}
export const NetCallMessageFragment: React.FC<NetCallMessageFragmentType> = ({ message, direction, onContextMenu }) => {
  const { t } = useTranslation()
  const { status, callType, chatType, roomCreateUser, duration } = message.body as NetCallMessage
  const multipleSelectVisible = useMultipleSelectVisible()
  // 动作发起者
  const isInitiator = useMemo(() => message.fromUserId === session.userId, [message.fromUserId])
  const isIncoming = useMemo(() => roomCreateUser !== session.userId, [roomCreateUser])
  const isSingleChat = chatType === 1

  const formatTime = isSingleChat ? formatGeneralTimeDuration(duration) : ""
  const isAudio = callType === LocalCallType.Audio

  const getCallTextByStatus = () => {
    const callTypeLabel = t("通话类型标题", { mode: isAudio ? t("语音") : t("视频") })
    switch (status) {
      case NetCallStatus.REJECT:
        return isInitiator ? t("已拒绝") : t("对方已拒绝")
      case NetCallStatus.DROPPED_CALL:
        return isIncoming ? `${t("通话中断")} ${formatTime}` : `${formatTime} ${t("通话中断")}`
      case NetCallStatus.TIMEOUT_NO_REPLY:
        return isInitiator ? t("超时未应答") : t("对方未应答")
      case NetCallStatus.CANCELED:
        return isInitiator ? t("已取消") : t("对方已取消")
      case NetCallStatus.END:
        return `${callTypeLabel}${t("群聊结束")}`
      case NetCallStatus.HANGUP:
        return isIncoming ? `${t("通话结束")}${formatTime}` : `${formatTime} ${t("通话结束")}`
      case NetCallStatus.OTHER_DEVICES:
        return t("已在其他设备接听")
      default:
        return isIncoming ? `${callTypeLabel}${formatTime}` : `${formatTime} ${callTypeLabel}`
    }
  }

  const getCallIcon = isIncoming ? (
    isAudio ? (
      <IncomingVoiceIcon />
    ) : (
      <IncomingVideoIcon />
    )
  ) : isAudio ? (
    <OutGoingVoiceIcon />
  ) : (
    <OutGoingVideoIcon />
  )

  return (
    <Grid
      container
      px={12}
      py={6}
      borderRadius={4}
      typography="messageCardContent"
      alignItems="center"
      sx={{
        cursor: multipleSelectVisible ? "pointer" : "text",
        userSelect: "text",
        wordBreak: "break-word",
      }}
      display={"inline-block"}
      onContextMenu={onContextMenu}
      {...chatMessageContentGridProps(direction)}
    >
      <Grid container alignItems="center" flexDirection={`${isIncoming ? "row" : "row-reverse"}`} gap={5}>
        {getCallTextByStatus()}
        {getCallIcon}
      </Grid>
    </Grid>
  )
}
