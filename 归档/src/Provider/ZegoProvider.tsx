import { createContext, Dispatch, RefObject, SetStateAction, useRef, useState } from "react"

import { NetCallStatus } from "~/proto"
import { GroupNetCallInfo } from "~/services/java/biz-sdk/ZeGoService"

export type ZeGoContextType = {
  receiveUserStatusMap: Record<string, NetCallStatus>
  setReceiveUserStatusMap?: Dispatch<SetStateAction<Record<string, NetCallStatus>>>
  groupNetCallInfo?: GroupNetCallInfo
  ringRef?: RefObject<HTMLAudioElement>
  startRing?: () => void
  stopRing?: () => void
  setGroupNetCallInfo?: Dispatch<SetStateAction<GroupNetCallInfo | undefined>>
}
export const ZeGoContext = createContext<ZeGoContextType>({
  receiveUserStatusMap: {},
  groupNetCallInfo: undefined,
})

export const ZeGoProvider = (props: any) => {
  const [receiveUserStatusMap, setReceiveUserStatusMap] = useState<ZeGoContextType["receiveUserStatusMap"]>({})
  const [groupNetCallInfo, setGroupNetCallInfo] = useState<ZeGoContextType["groupNetCallInfo"]>()
  // 提示音播放
  const ringRef = useRef<HTMLAudioElement>(null)

  const startRing = () => {
    if (ringRef?.current) {
      ringRef.current.currentTime = 0
      ringRef.current.play()
    }
  }

  const stopRing = () => {
    ringRef?.current?.pause()
  }

  return (
    <ZeGoContext.Provider
      value={{
        receiveUserStatusMap,
        setReceiveUserStatusMap,
        groupNetCallInfo,
        setGroupNetCallInfo,
        startRing,
        stopRing,
        ringRef,
      }}
    >
      {props.children}
    </ZeGoContext.Provider>
  )
}
