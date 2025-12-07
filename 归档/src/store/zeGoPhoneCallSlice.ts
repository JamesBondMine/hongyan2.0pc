import { createSlice, EntityId, PayloadAction } from "@reduxjs/toolkit"

import type { CallMode, CallRole, PhoneCallState, RtcConnection } from "~/proto"
import { NetCallStatus } from "~/proto"
import { ReceiveUserInfo } from "~/services/java/biz-sdk/type"
import { ChatType } from "~/services/java/biz-sdk/ZeGoService"

export enum LocalCallType {
  Audio = 1,
  Video = 2,
}
export type ZeGoPhoneCallState = {
  showCallDialog: boolean
  showInvitationDialog: boolean
  roomCreateUser?: string
  callState?: PhoneCallState
  friendUserId?: EntityId
  role?: CallRole
  mode?: CallMode
  hash?: string
  connection?: RtcConnection
  chatType?: ChatType
  // 通话id
  token?: string
  roomId?: string
  callId?: number
  receiveUserInfo?: ReceiveUserInfo[]
  callType?: LocalCallType // 1: 语音 2： 视频
  //
  callStatus?: NetCallStatus
  groupCallIds?: EntityId[]
}

/**
 * 音视频单聊 slice
 */
export const zeGoPhoneCallSlice = createSlice({
  name: "zeGoPhoneCall",
  initialState: {} as ZeGoPhoneCallState,
  reducers: {
    setShowCallDialog(state, action: PayloadAction<boolean>) {
      state.showCallDialog = action.payload
    },
    setShowInvitationDialog(state, action: PayloadAction<boolean>) {
      state.showInvitationDialog = action.payload
    },
    setCallState(state, action: PayloadAction<PhoneCallState>) {
      state.callState = action.payload
    },
    setFriendUserId(state, action: PayloadAction<EntityId>) {
      state.friendUserId = action.payload
    },
    setRole(state, action: PayloadAction<CallRole>) {
      state.role = action.payload
    },
    setMode(state, action: PayloadAction<CallMode>) {
      state.mode = action.payload
    },
    setHash(state, action: PayloadAction<string>) {
      state.hash = action.payload
    },
    setToken(state, action: PayloadAction<string>) {
      state.token = action.payload
    },
    setRoomId(state, action: PayloadAction<string>) {
      state.roomId = action.payload
    },
    setCallId(state, action: PayloadAction<number>) {
      state.callId = action.payload
    },
    setChatType(state, action: PayloadAction<ChatType>) {
      state.chatType = action.payload
    },
    setReceiveUserInfo(state, action: PayloadAction<ReceiveUserInfo[]>) {
      state.receiveUserInfo = action.payload
    },
    setConnection(state, action: PayloadAction<RtcConnection>) {
      state.connection = action.payload
    },
    setRoomCreateUser(state, action: PayloadAction<string>) {
      state.roomCreateUser = action.payload
    },
    setCallType(state, action: PayloadAction<LocalCallType>) {
      state.callType = action.payload
    },
    setCallStatus(state, action: PayloadAction<NetCallStatus>) {
      state.callStatus = action.payload
    },
    setGroupCallIds(state, action: PayloadAction<EntityId[]>) {
      state.groupCallIds = action.payload
    },
    cleanup(state) {
      state.role = undefined
      // state.mode = undefined
      // state.hash = undefined
      state.token = undefined
      state.connection = undefined
      state.callState = undefined
      state.friendUserId = undefined
      state.roomCreateUser = undefined
      state.callType = undefined
      state.callStatus = undefined
    },
  },
})

export const {
  setCallState,
  setFriendUserId,
  setChatType,
  setShowCallDialog,
  setToken,
  setRoomId,
  setCallId,
  setReceiveUserInfo,
  setShowInvitationDialog,
  setRoomCreateUser,
  setCallType,
  setCallStatus,
  setRole,
  cleanup,
  setGroupCallIds,
} = zeGoPhoneCallSlice.actions
