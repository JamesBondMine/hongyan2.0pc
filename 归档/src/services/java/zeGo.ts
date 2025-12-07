import { EntityId } from "@reduxjs/toolkit"

import { CallCreateParams, CallInfoResponse } from "~/services/java/biz-sdk/ZeGoService"
import { bizClient } from "~/services/java/clients"

export const callAccept = async (callId: number) => {
  return await bizClient.zeGo.callAccept(callId)
}

export const callCancel = async (callId: number) => {
  return await bizClient.zeGo.callCancel(callId)
}

export const callCreate = async (params: CallCreateParams) => {
  return await bizClient.zeGo.callCreate(params)
}

export const callHangUp = async (callId: number) => {
  return await bizClient.zeGo.callHangUp(callId)
}

export const callReject = async (callId: number) => {
  return await bizClient.zeGo.callReject(callId)
}

export const callRing = async (callId: number) => {
  return await bizClient.zeGo.callRing(callId)
}

export const loginRoomSuccessCallback = async (callId: number) => {
  return await bizClient.zeGo.loginRoomSuccessCallback(callId)
}

export const groupInvite = async (callId: number, friendIds: EntityId[]) => {
  return await bizClient.zeGo.groupInvite(callId, friendIds)
}

export const groupJoin = async (callId: number) => {
  return await bizClient.zeGo.groupJoin(callId)
}

export const getGroupNetCallInfo = async (groupId: EntityId) => {
  return await bizClient.zeGo.getGroupNetCallInfo(groupId)
}

export const getCallInfo = async (callId: number): Promise<CallInfoResponse> => {
  return await bizClient.zeGo.getCallInfo(callId)
}
