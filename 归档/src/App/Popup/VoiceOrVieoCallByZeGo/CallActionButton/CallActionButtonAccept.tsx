import { useTranslation } from "react-i18next"

import { CallActionButton } from "~/App/Popup/VoiceOrVieoCallByZeGo/CallActionButton/CallActionButton"
import { useFlashToast } from "~/hooks"
import { ChatType } from "~/services/java/biz-sdk/ZeGoService"
import { callAccept } from "~/services/java/zeGo"
import { useAppSelector } from "~/store"
import { isShowErrorMessage } from "~/utils/service"

import { ReactComponent as AcceptIcon } from "./assets/icon-meeting-accept.svg"

export const CallActionButtonAccept = ({ onClick }: { onClick?: () => void }) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const phoneCallState = useAppSelector((state) => state.zeGoPhoneCall)
  const isFriendCall = phoneCallState.chatType === ChatType.SINGLE_CHAT
  const callId = phoneCallState.callId

  return (
    <CallActionButton
      title={t("接听")}
      background="linear-gradient(135deg, #70CE43 0%, #2AC230 100%)"
      icon={<AcceptIcon />}
      onClick={async () => {
        try {
          if (isFriendCall) {
            callId && (await callAccept(callId))
          } else {
            /* empty */
          }
        } catch (error: any) {
          if (isShowErrorMessage(error)) {
            flashToast(error.message)
          }
        }

        onClick && onClick()
      }}
    />
  )
}
