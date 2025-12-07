import { useUnmount } from "ahooks"
import React, { useContext, useEffect, useMemo } from "react"

import { CallInvitationDialog } from "~/App/Popup/VoiceOrVieoCallByZeGo/CallInvitationDialog"
import { GroupAudioCallDialogByZeGo } from "~/App/Popup/VoiceOrVieoCallByZeGo/GroupAudioCallDialogByZeGo"
import { GroupVideoCallDialogByZeGo } from "~/App/Popup/VoiceOrVieoCallByZeGo/GroupVideoCallDialogByZeGo"
import { VoiceCallDialogByZego } from "~/App/Popup/VoiceOrVieoCallByZeGo/VoiceCallDialogByZego"
import Ring from "~/App/View/assets/ring.aac"
import { NetCallStatus } from "~/proto"
import { ZeGoContext } from "~/Provider/ZegoProvider"
import { ChatType } from "~/services/java/biz-sdk/ZeGoService"
import { LocalCallType, useAppSelector } from "~/store"

import { VideoCallDialogByZeGo } from "./VideoCallDialogByZego"

export const VoiceOrVideoCallPopupByZego = () => {
  const phoneCallState = useAppSelector((state) => state.zeGoPhoneCall)
  const { ringRef } = useContext(ZeGoContext)
  const { startRing, stopRing } = useContext(ZeGoContext)
  const isWaiting = useMemo(
    () => phoneCallState.callStatus === NetCallStatus.WAITING_TO_CONNECT,
    [phoneCallState.callStatus],
  )
  useEffect(() => {
    if (isWaiting && (phoneCallState.showInvitationDialog || phoneCallState.showCallDialog)) {
      startRing?.()
    } else {
      stopRing?.()
    }
  }, [isWaiting])

  useUnmount(() => {
    stopRing?.()
  })

  return (
    <>
      {phoneCallState.showInvitationDialog ? <CallInvitationDialog /> : null}
      {phoneCallState.showCallDialog ? (
        phoneCallState?.chatType === ChatType.SINGLE_CHAT ? (
          phoneCallState?.callType === LocalCallType.Audio ? (
            <VoiceCallDialogByZego />
          ) : (
            <VideoCallDialogByZeGo />
          )
        ) : phoneCallState?.callType === LocalCallType.Audio ? (
          <GroupAudioCallDialogByZeGo />
        ) : (
          <GroupVideoCallDialogByZeGo />
        )
      ) : null}
      {/*音视频提示音*/}
      <audio ref={ringRef} loop>
        <source src={Ring} type="audio/mp3" />
      </audio>
    </>
  )
}
