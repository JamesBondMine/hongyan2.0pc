import { createSlice, EntityId, PayloadAction } from "@reduxjs/toolkit"

import type { CallMode, CallRole, PhoneCallState, RtcConnection } from "~/proto"

type State = {
  showCallDialog: boolean
  showInvitationDialog: boolean
  callState?: PhoneCallState
  friendUserId?: EntityId
  role?: CallRole
  mode?: CallMode
  hash?: string
  connection?: RtcConnection
}

/**
 * 音视频单聊 slice
 */
export const phoneCallSlice = createSlice({
  name: "phoneCall",
  initialState: {} as State,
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
    setConnection(state, action: PayloadAction<RtcConnection>) {
      state.connection = action.payload
    },
    cleanup(state) {
      state.role = undefined
      state.mode = undefined
      state.hash = undefined
      state.connection = undefined
      state.callState = undefined
      state.friendUserId = undefined
    },
  },
})
