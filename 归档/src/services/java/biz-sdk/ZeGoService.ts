import { EntityId } from "@reduxjs/toolkit"

import { BaseService, Client } from "~/services/java/base"
import { CallCreateResponse, ReceiveUserInfo } from "~/services/java/biz-sdk/type"
import { LocalCallType } from "~/store/zeGoGroupCallSlice"

export enum CallType {
  Voice = "Voice",
  Video = "Video",
}

export enum ChatType {
  SINGLE_CHAT = "SINGLE_CHAT",
  GROUP_CHAT = "GROUP_CHAT",
  // 其他服务端状态，后期可能要用
  // OPEN_CHAT = "OPEN_CHAT",
  // GROUP_HAIR = "GROUP_HAIR",
  // SYSTEM_NOTICE = "SYSTEM_NOTICE",
  // SERVER_MESSAGE = "SERVER_MESSAGE",
}

export type CallCreateParams = {
  callType: CallType
  chatType: ChatType
  friendIds: EntityId[]
  groupId?: EntityId
}

export type CallInfoResponse = {
  receiveUserInfo: ReceiveUserInfo[]
  roomId: string
  token: string
}

export type GroupNetCallInfo = {
  callId: number
  callType: LocalCallType
  receiveUserInfo: ReceiveUserInfo[]
}
/**
 * 即构服务
 */
export class ZeGoService extends BaseService {
  /**
   * 构建用户服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "call")
  }

  /**
   * 创建通话
   * @link http://114.116.9.52:8201/doc.html#/default/%E9%9F%B3%E8%A7%86%E9%A2%91%E6%8E%A5%E5%8F%A3/createUsingPOST
   *
   * @param params
   */
  async callCreate(params: CallCreateParams) {
    //  TODO 返回值类型待定义
    return this._client.postJSON<CallCreateResponse>(`${this._pathPrefix}/create`, params)
  }

  /**
   * 接听通话
   * @param callId
   */
  async callAccept(callId: number) {
    return this._client.postJSON(`${this._pathPrefix}/accept`, { callId })
  }

  /**
   * 取消通话
   * @param callId
   */
  async callCancel(callId: number) {
    return this._client.postJSON(`${this._pathPrefix}/cancel`, { callId })
  }

  /**
   * 挂断通话
   * @param callId
   */
  async callHangUp(callId: number) {
    return this._client.postJSON(`${this._pathPrefix}/hangUp`, { callId })
  }

  /**
   * 拒绝通话
   * @param callId
   */
  async callReject(callId: number) {
    return this._client.postJSON(`${this._pathPrefix}/reject`, { callId })
  }

  /**
   * 开始响铃
   * @param callId
   */
  async callRing(callId: number) {
    return this._client.postJSON(`${this._pathPrefix}/ring`, { callId })
  }

  /**
   * 加入房间成功后，告知后端
   * @param callId
   */
  async loginRoomSuccessCallback(callId: number) {
    return this._client.postJSON(`${this._pathPrefix}/confirmJoin`, { callId })
  }

  /**
   * 群聊邀请 群聊视频时调用
   * @param callId
   */
  async groupInvite(callId: number, friendIds: EntityId[]) {
    return this._client.postJSON(`${this._pathPrefix}/invite`, { callId, friendIds })
  }
  /**
   * 群聊加入 群聊视频时调用
   * @param callId
   */
  async groupJoin(callId: number): Promise<CallInfoResponse> {
    return this._client.postJSON(`${this._pathPrefix}/join`, { callId })
  }

  /**
   * 查询当前群聊是否正在通话
   * @param groupId
   */
  async getGroupNetCallInfo(groupId: EntityId): Promise<GroupNetCallInfo | undefined> {
    return this._client.postJSON(`${this._pathPrefix}/getGroupNetCallInfo`, { groupId })
  }

  /**
   * 获取通话信息（
   * 使用场景:
   *  1.在接受通话的时候
   * ）
   * @param callId
   */
  async getCallInfo(callId: number): Promise<CallInfoResponse> {
    return this._client.postJSON(`${this._pathPrefix}/callInfo`, { callId })
  }
}
