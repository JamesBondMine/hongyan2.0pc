import { EntityId } from "@reduxjs/toolkit"
import { useContext, useMemo, useRef } from "react"
import Storage from "store"
import { ZegoExpressEngine } from "zego-express-engine-webrtc"
import { ZegoStreamView } from "zego-express-engine-webrtc/sdk/code/zh/ZegoStreamView.web"
import { ZegoUser } from "zego-express-engine-webrtc/sdk/src/common/zego.entity"

import { OssStorage } from "~/constant"
import { ZG } from "~/constant/ZG"
import { ZeGoContext } from "~/Provider/ZegoProvider"
import { getGroupNetCallInfo, loginRoomSuccessCallback } from "~/services/java/zeGo"
import { LocalCallType, useAppSelector } from "~/store"

export type CAMERA_STATUS = "OPEN" | "MUTE"
export type RoomUserUpdateCallBack = (roomID: string, updateType: "DELETE" | "ADD", userList: ZegoUser[]) => void
export const useZeGo = (
  callType: LocalCallType,
  roomUserUpdate: RoomUserUpdateCallBack = (roomID, updateType, userList) => {
    console.log(roomID, updateType, userList)
  },
) => {
  const phoneCallState = useAppSelector((state) => state.zeGoPhoneCall)
  const zeGoInstanceRef = useRef<ZegoExpressEngine>()
  const zeGoLocalStreamRef = useRef<MediaStream>()
  const localViewRef = useRef<ZegoStreamView>()
  const remoteViewMapRef = useRef<Record<string, ZegoStreamView | undefined>>({})
  const cameraStatusMapRef = useRef<Record<string, CAMERA_STATUS>>({})

  const initZeGo = (userID: EntityId, userName: string) => {
    const { token, roomId, callId } = phoneCallState

    if (!roomId || !token || !callId) return

    const zeGo = new ZegoExpressEngine(ZG.AppID, ZG.server)

    zeGo.setLogConfig({
      logLevel: "error",
      remoteLogLevel: "error",
    })
    zeGo.on("remoteCameraStatusUpdate", (streamID, status) => {
      cameraStatusMapRef.current[streamID] = status
    })
    zeGo.on("roomStateChanged", async (roomId, reason, errorCode, extendedData) => {
      if (reason == "LOGINED") {
        console.log("与房间连接成功，只有当房间状态是连接成功时，才能进行推流、拉流等操作。", errorCode, extendedData)
      }
    })
    zeGo.on("roomUserUpdate", roomUserUpdate)
    zeGo.on("roomStreamUpdate", (roomId, updateType, streamList, extendedData) => {
      if (updateType == "ADD") {
        // 流新增，开始拉流
        streamList.forEach(async (item) => {
          const streamID = item.streamID
          const remoteStream = await zeGo.startPlayingStream(streamID)
          // 创建媒体流播放组件
          remoteViewMapRef.current[streamID] = zeGo.createRemoteStreamView(remoteStream)
          cameraStatusMapRef.current[streamID] = "OPEN"
        })
      } else if (updateType == "DELETE") {
        // 流删除，通过流删除列表 streamList 中每个流的 streamID 进行停止拉流。
        streamList.forEach((item) => {
          const streamID = item.streamID
          remoteViewMapRef.current[streamID] = undefined
          zeGo.stopPlayingStream(streamID)
        })
      }
    })
    zeGo
      .loginRoom(roomId, token, { userID: `${userID}`, userName }, { userUpdate: true })
      .then(async (result) => {
        if (result) {
          await loginRoomSuccessCallback(callId)
          // 与房间连接成功，只有当房间状态是连接成功时，才能进行推流、拉流等操作。
          // 创建流、预览
          const microphones = await zeGo.getMicrophones()
          const { deviceID } = microphones[0]
          //
          // 获取全媒体设备接口，需要提前申请麦克风允许权限。
          // 调用 createStream 接口后，需要等待 ZEGO 服务器返回流媒体对象才能执行后续操作
          const localStream = await zeGo.createStream({
            camera: {
              video: callType === LocalCallType.Video,
              audio: true,
              audioInput: deviceID,
            },
          })
          // 创建媒体流播放组件
          const localView = zeGo.createLocalStreamView(localStream)
          localView.play("local-video", {
            objectFit: "cover",
            enableAutoplayDialog: true,
          })
          localViewRef.current = localView
          // 开始推流，将自己的音视频流推送到 ZEGO 音视频云，此处 streamID 由用户定义，需全局唯一
          const streamID = `${userID}`
          zeGo.startPublishingStream(streamID, localStream)
          zeGoLocalStreamRef.current = localStream
        }
      })
      .catch((e) => {})
    zeGoInstanceRef.current = zeGo
  }

  return { initZeGo, zeGoInstanceRef, zeGoLocalStreamRef, localViewRef, remoteViewMapRef, cameraStatusMapRef }
}

export const useGroupCallInfo = () => {
  const { setGroupNetCallInfo } = useContext(ZeGoContext)
  const updateGroupCallInfo = async (groupId: EntityId) => {
    const res = await getGroupNetCallInfo(groupId)
    setGroupNetCallInfo?.(res)
  }

  return { updateGroupCallInfo }
}

export const useReceiveInfos = () => useAppSelector((state) => state.zeGoPhoneCall.receiveUserInfo)

export const useMediaChatConfig = () => {
  const mediaChatConfig = Storage.get(OssStorage.HTTP_NETWORK)?.data?.video_source_config
  const isZeGoMediaChat = useMemo(() => mediaChatConfig === "1", [mediaChatConfig])
  const isLiveKitMediaChat = useMemo(() => mediaChatConfig === "0", [mediaChatConfig])

  return { isZeGoMediaChat, isLiveKitMediaChat }
}
