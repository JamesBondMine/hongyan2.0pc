import { createSlice, EntityId, PayloadAction } from "@reduxjs/toolkit"

import {
  CallMode,
  CallRole,
  GroupCallAction,
  GroupCallParticipant,
  GroupCallParticipantStatus,
  GroupCallStage,
  RtcConnection,
} from "~/proto"

type State = {
  showCallDialog: boolean
  showInvitationDialog: boolean
  action?: GroupCallAction
  participants?: GroupCallParticipant[]
  role?: CallRole
  mode?: CallMode
  hash?: string
  connection?: RtcConnection
  stage?: GroupCallStage
  initiatorId?: EntityId
}

/**
 * 音视频群聊 slice
 */
export const groupCallSlice = createSlice({
  name: "groupCall",
  initialState: {} as State,
  reducers: {
    setShowCallDialog(state, action: PayloadAction<boolean>) {
      state.showCallDialog = action.payload
    },
    setShowInvitationDialog(state, action: PayloadAction<boolean>) {
      state.showInvitationDialog = action.payload
    },
    setAction(state, action: PayloadAction<GroupCallAction>) {
      state.action = action.payload
    },
    setParticipants(state, action: PayloadAction<GroupCallParticipant[]>) {
      state.participants = action.payload
    },
    updateParticipantStatus(
      state,
      action: PayloadAction<{
        id: EntityId
        status: GroupCallParticipantStatus
      }>,
    ) {
      const participant = state.participants?.find((p) => p.id === action.payload.id)

      if (participant) {
        participant.status = action.payload.status
      }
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
    setStage(state, action: PayloadAction<GroupCallStage>) {
      state.stage = action.payload
    },
    setInitiatorId(state, action: PayloadAction<EntityId>) {
      state.initiatorId = action.payload
    },
    cleanup(state) {
      state.role = undefined
      state.mode = undefined
      state.hash = undefined
      state.connection = undefined
      state.participants = undefined
      state.action = undefined
      state.stage = undefined
      state.initiatorId = undefined
    },
  },
})
