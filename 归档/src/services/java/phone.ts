import type { EntityId } from "@reduxjs/toolkit"

import type { CallMode, GroupCallDiscardReason, PhoneCallDiscardReason } from "~/proto"

import { phoneClient } from "./clients"

export const requestCall = async (to_id: EntityId, mode: CallMode) => {
  return phoneClient.phone.requestCall(to_id, mode)
}

export const receiveCall = async (hash: string) => {
  return phoneClient.phone.receiveCall(hash)
}

export const confirmCall = async (hash: string) => {
  return phoneClient.phone.confirmCall(hash)
}

export const acceptCall = async (hash: string) => {
  return phoneClient.phone.acceptCall(hash)
}

export const discardCall = async (hash: string, reason: PhoneCallDiscardReason) => {
  return phoneClient.phone.discardCall(hash, reason)
}

export const groupRequest = async (chat_id: EntityId, to_id: EntityId[], mode: CallMode) => {
  return phoneClient.phone.groupRequest(chat_id, to_id, mode)
}

export const groupAccept = async (hash: string) => {
  return phoneClient.phone.groupAccept(hash)
}

export const groupInvite = async (hash: string, user_id: EntityId[]) => {
  return phoneClient.phone.groupInvite(hash, user_id)
}

export const groupJoin = async (hash: string) => {
  return phoneClient.phone.groupJoin(hash)
}

export const groupDiscard = async (hash: string, reason: GroupCallDiscardReason) => {
  return phoneClient.phone.groupDiscard(hash, reason)
}

export const groupGetChatCall = async (chat_id: EntityId) => {
  return phoneClient.phone.groupGetChatCall(chat_id)
}
