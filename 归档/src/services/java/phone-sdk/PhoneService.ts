import type { EntityId } from "@reduxjs/toolkit"

import {
  CallMode,
  ChatCall,
  GroupCallDiscardReason,
  GroupCallParticipant,
  GroupCallStage,
  PhoneCallDiscardReason,
  RtcConnection,
} from "~/proto"
import { BaseService, Client } from "~/services/java/base"

export type GroupCallAcceptResponse = {
  hash: string
  participants: GroupCallParticipant[]
  connection: RtcConnection
}

export class PhoneService extends BaseService {
  constructor(client: Client) {
    super(client, "phone")
  }

  // 单聊请求
  async requestCall(to_id: EntityId, mode: CallMode) {
    return this._client.postJSON<{
      hash: string
      mode: CallMode
    }>("/requestCall", { to_id, mode })
  }

  // 单聊收到
  async receiveCall(hash: string) {
    return this._client.postJSON<boolean>("/receiveCall", { hash })
  }

  // 单聊拒绝
  async discardCall(hash: string, reason: PhoneCallDiscardReason) {
    return this._client.postJSON<boolean>("/discardCall", { hash, reason })
  }

  // 单聊接听
  async acceptCall(hash: string) {
    return this._client.postJSON<boolean>("/acceptCall", { hash })
  }

  // 单聊确认
  async confirmCall(hash: string) {
    return this._client.postJSON<{
      hash: string
      connection: RtcConnection
    }>("/confirmCall", { hash })
  }

  // 群聊请求
  async groupRequest(chat_id: EntityId, to_id: EntityId[], mode: CallMode) {
    return this._client.postJSON<{
      hash: string
      stage: GroupCallStage
      connection: RtcConnection
      participants: GroupCallParticipant[]
    }>("/group/request", { chat_id, to_id, mode })
  }

  // 群聊接听
  async groupAccept(hash: string) {
    return this._client.postJSON<GroupCallAcceptResponse>("/group/accept", { hash })
  }

  // 群聊邀请
  async groupInvite(hash: string, user_id: EntityId[]) {
    return this._client.postJSON<boolean>("/group/invite", { hash, user_id })
  }

  // 群聊加入
  async groupJoin(hash: string) {
    return this._client.postJSON<{
      hash: string
      participants: EntityId[]
      connection: RtcConnection
    }>("/group/join", { hash })
  }

  // 群聊结束/拒绝/离开
  async groupDiscard(hash: string, reason: GroupCallDiscardReason) {
    return this._client.postJSON<boolean>("/group/discard", { hash, reason })
  }

  // 群聊获得当前的信息
  async groupGetChatCall(chat_id: EntityId) {
    return this._client.postJSON<ChatCall | null>("/group/getChatCall", { chat_id })
  }
}
