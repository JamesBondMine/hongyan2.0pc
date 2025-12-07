import { EntityId } from "@reduxjs/toolkit"

import { NetCallStatus } from "~/proto"
import { IMChatMessage_MessageType } from "~/proto/im_message"

export type CreateHairGroupParams = {
  label: string //标签名字,为空传未命名
  userUidList: EntityId[] //{好友id1,好友id2}
  groupUidList: EntityId[]
}

export type SendHairMessageParams = {
  body: string
  labelId: CreateHairGroupParams["label"] // 群发组ID
  mtype?: IMChatMessage_MessageType
}

export enum GroupSendingStatus {
  SENDING = 1,
  SUCCESS = 2,
  ERROR = 3,
}
export type GroupSendingFragmentType = {
  id: string
  body: string
  labelId: string
  label: string
  totalCount: number
  errorCount: number
  status: GroupSendingStatus
  sendTime: string
  userUidList: string[]
  mtype: number
}
export type getGroupHairMessageListResponse = {
  records: GroupSendingFragmentType[]
  total: number
  size: number
  current: number
  orders: any[]
  hitCount: boolean
  searchCount: boolean
  pages: number
}

export interface GetGroupHairUserListResponseFragmentType {
  id: number
  labelId: string
  memberUid?: string
  errorMsg?: string
  taskId?: string
  errorUserUid?: string
  type?: string
  chatType?: number
}

export interface GetGroupHairUserListResponseType {
  records: GetGroupHairUserListResponseFragmentType[]
  total: number
  size: number
  current: number
  orders: any[]
  hitCount: boolean
  searchCount: boolean
  pages: number
}

export type CallCreateResponse = {
  callId: number
  roomId: string
  token: string
  timeOut: number
  receiveUserInfo: ReceiveUserInfo[]
}
export type ReceiveUserInfo = {
  nickname: string
  avatar: string
  userUid: EntityId
}
