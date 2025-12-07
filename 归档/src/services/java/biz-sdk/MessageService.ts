import { DEFAULT_FRIEND_ID } from "~/constant"
import { parseConversationId } from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import { IMChatMessage_MessageType, IMServerMessage_ServerMsgType } from "~/proto/im_message"
import type { AddHeaders } from "~/services/api"
import { BaseService, Client } from "~/services/java/base"
import { PaymentNoticeDialogHistory } from "~/services/java/biz-sdk/DialogServie"
import { session } from "~/session"
import { EntityId, generateId } from "~/utils"

/**
 * 消息撤回的响应
 */
export type MessageRecallResponse = boolean
export type BufferType = Buffer
/**
 * 消息删除的响应
 */
export type DeleteMsgResponse = {
  delMsgId: string
  delUserUid: string
  friendUserUid: string
  delMsgTime: number
}
/**
 * 消息清空的响应
 */
export type ClearMsgResponse = {
  delMsgId: string
  delMsgTime: number
}

export type FindSingleOffLineMessageParams = {
  fromUid: string
  pageNumber?: number
  pageSize?: number
  pageStart?: number
}

/**
 * 查询群聊消息记录参数
 */
export type FindGroupMessageParams = {
  /**
   *  群组ID
   */
  groupId: EntityId
  /**
   * 是否查询小于传入的消息ID的消息记录,1:是 2:否、默认:否
   */
  isThanMsgId?: 1 | 2
  /**
   *  起始页(从1开始)
   */
  pageNumber?: number
  /**
   *  每页数据大小
   */
  pageSize?: number
  /**
   * 起始索引(从0开始)
   */
  pageStart?: number
  /**
   *  服务端消息ID
   */
  sMsgId?: EntityId
  // 当前最新的一条消息id，在断网重连后，增量更新
  firstMessageId?: EntityId
}

/**
 * 查询单聊消息记录
 */
export type FindSingleMessageParams = {
  /**
   * 查询消息区间时结束的服务端消息ID(如果isThanMsgId传值为是该值则需要小于sMsgId，反之则需要大于sMsgId)
   */
  endSMsgId?: EntityId
  /**
   * 发送者ID
   */
  fromUid?: EntityId
  /**
   * 是否查询小于传入的消息ID的消息记录,1:是 2:否、默认:否
   */
  isThanMsgId?: 1 | 2
  /**
   * 起始页(从1开始)
   */
  pageNumber?: number
  /**
   * 每页数据大小
   */
  pageSize?: number
  /**
   *  起始索引(从0开始)
   */
  pageStart?: number
  /**
   *  服务端消息ID
   */
  sMsgId?: string
  // 当前最新的一条消息id，在断网重连后，增量更新
  firstMessageId?: EntityId
}

/**
 * 查询单聊消息记录
 */
export type FindServerMessageParams = {
  // 查询消息区间时结束的服务端消息ID(如果isThanMsgId传值为是该值则需要小于sMsgId，反之则需要大于sMsgId)
  endSMsgId?: string
  // 发送者ID
  fromUid?: string
  // 是否查询小于传入的消息ID的消息记录
  isThanMsgId?: 1 | 2
  // 服务端消息ID
  sMsgId?: string
  // 消息类型，详情查看ProtoBuf
  sMsgType?: IMServerMessage_ServerMsgType
  // 当前页码
  current?: number
  // 每页数量
  size?: number
}

export type LoadMessagePragmas = {
  // 查询消息区间时结束的服务端消息ID(如果isThanMsgId传值为是该值则需要小于sMsgId，反之则需要大于sMsgId)
  endSMsgId?: string
  // 是否查询小于传入的消息ID的消息记录,1:是 2:否、默认:否
  isThanMsgId?: 1 | 2
  // 服务端消息ID
  sMsgId?: string
  // 消息类型，详情查看ProtoBuf
  sMsgType?: IMServerMessage_ServerMsgType
  pageSize?: number
  pageNumber?: number
  conversationId: EntityId
}

export interface IPagerResult<DATA> {
  current: number
  pages: number
  rows: DATA[]
  total: number
}

export enum MESSAGE_STATUS {
  DELETED = 0, // 删除的消息
  NORMAL = 1, // 正常的消息
  RECALL = 2, // 自己撤回的消息
}

export type SingleMessage = {
  body: string
  ctype: number
  fromUid: EntityId
  icon: string
  id: string
  isRead: boolean
  msgId: EntityId
  mtype: IMChatMessage_MessageType
  nick: string
  referenceMsgId: EntityId
  sendTime: number
  smsgId: string
  smsgIdList: string
  snapchat: string
  status: MESSAGE_STATUS
  toUid: EntityId
}

export type GroupMessage = {
  body: string //
  ctype: number //
  fromUid: EntityId //
  icon: string //
  id: string
  isAck: 1 | 2
  isEncry: 1 | 2
  isRead: boolean //
  msgId: EntityId //
  mtype: IMChatMessage_MessageType //
  nick: string //
  referenceMsgId: EntityId //
  sendTime: number //
  smsgId: string //
  snapchat: string
  status: MESSAGE_STATUS //
  toUid: EntityId //
  totalNeedReadCount: number //
  haveReadCount: number //
}

// 通过接口返回的消息
export type FindMessage = {
  body: string
  ctype: number
  fromUid: EntityId
  icon: string
  id: string
  isRead: boolean
  msgId: EntityId
  mtype: IMChatMessage_MessageType
  nick: string
  referenceMsgId: EntityId
  sendTime: number
  smsgId: string
  snapchat: string
  status: MESSAGE_STATUS
  toUid: EntityId
  totalNeedReadCount?: number
  haveReadCount?: number
}

export interface DialogMessage {
  avatar: string
  dialogId: EntityId
  dialogType: number
  nickname: string
  id?: string | number
}

// 预检接口返回的信息
export type MessageForPreCheck = {
  dialogs: Array<DialogMessage>
  forwardCount: number
}
//异常信息
export type ExceptionInfo = {
  code: number
  codeMsg: string
  message: string
}
export type MessageForPreCheckRes = {
  dialogInfo: DialogMessage
  exceptionInfo: ExceptionInfo
}

/**
 * 查询单聊消息记录结果
 */
export type FindSingleMessageResult = IPagerResult<SingleMessage>

export type FindGroupMessageResult = IPagerResult<GroupMessage>

export type FindMessageResult = IPagerResult<FindMessage | PaymentNoticeDialogHistory>

/**
 * 消息已读上报的响应
 */
export type ReadMessageResponse = boolean

/**
 * 单聊消息免打扰的响应
 */
export type SingleMessagePromtResponse = boolean

/**
 * 群聊消息免打扰/关闭免打扰的响应
 */
export type GroupChatNoPromtResponse = boolean

/**
 * 单聊消息置顶的响应
 */
export type SingleMessageTopResponse = boolean

/**
 * 群聊消息置顶/取消置顶的响应
 */
export type GroupMsgTopResponse = boolean

/**
 * 消息服务
 */
export class MessageService extends BaseService {
  /**
   * 构建消息服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "message")
  }

  /**
   * 消息撤回
   * @link http://114.116.9.52:8301/doc.html#/default/消息类操作接口/messageRecallUsingPOST
   *  uid 撤回当前消息所在用户的 userid
   *  chatType 聊天类型
   *  receiveId 消息接收者的用户 ID
   *  sMsgId 服务器消息 ID
   * @returns 消息撤回的响应
   */
  async messageRecall(param: {
    uid: number | string | undefined
    sMsgId: string
    chatType: number
    receiveId: string
  }): Promise<MessageRecallResponse> {
    const { chatType, uid, receiveId, sMsgId } = param
    const userId = session.userId
    const username = session.username

    return this._client.postJSON<MessageRecallResponse>(`${this._pathPrefix}/messageRecall`, {
      chatType,
      operateUid: userId,
      operateNick: username,
      receiveId,
      sMsgId,
      uid,
      userUid: userId,
      status: 2, // 固定参数
    })
  }

  /**
   * 消息删除
   * @link http://114.116.9.52:8301/doc.html#/default/消息类操作接口/deleteMsgUsingPOST
   *
   * @param chatType 聊天类型
   * @param operationStatus 1：单向删除；2：双向删除
   * @param receiveId 消息接收者的用户 ID
   * @param sMsgId 服务器消息 ID
   * @returns 消息删除的响应
   */
  async deleteMsg(
    chatType: number,
    operationStatus: 1 | 2,
    receiveId: string,
    sMsgId: string,
  ): Promise<DeleteMsgResponse> {
    return this._client.postJSON<DeleteMsgResponse>(`${this._pathPrefix}/deleteMsg`, {
      msgId: `DELETE-${generateId()}`,
      chatType,
      operationStatus,
      receiveId,
      sMsgId,
      userUid: session.userId,
    })
  }

  /**
   * 批量删除消息
   * @param chatType 聊天类型
   * @param operationStatus 1：单向删除；2：双向删除
   * @param receiveId 消息接收者的用户 ID
   * @param msgIdList 待删除消息id数组
   */
  async deleteMsgs(
    chatType: number,
    operationStatus: 1 | 2,
    receiveId: string,
    msgIdList: EntityId[],
  ): Promise<DeleteMsgResponse> {
    return this._client.postJSON<DeleteMsgResponse>(`${this._pathPrefix}/deleteMsg`, {
      chatType,
      operationStatus,
      receiveId,
      msgIdList,
      userUid: session.userId,
    })
  }

  /**
   * 消息清空
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/%E6%B6%88%E6%81%AF%E7%B1%BB%E6%93%8D%E4%BD%9C%E6%8E%A5%E5%8F%A3/clearMessageUsingPOST
   *
   * @param chatType 聊天类型
   * @param receiveId 消息接收者的用户 ID 或群组id
   * @returns 消息删除的响应
   */
  async clearMsg(chatType: number, receiveId: string): Promise<ClearMsgResponse> {
    return this._client.postJSON<ClearMsgResponse>(`${this._pathPrefix}/clearMessage`, {
      chatType,
      receiveId,
      userUid: session.userId,
    })
  }

  /**
   * 消息已读上报
   * @link http://114.116.9.52:8301/doc.html#/default/消息类操作接口/readMessageUsingPOST
   *
   * @param chatType 聊天类型
   * @param groupId 群组 ID
   * @param sendMsgUserUid 消息发送方用户 ID
   * @param smsgId 服务器消息 ID
   * @returns 消息已读上报的响应
   */
  async readMessage(
    chatType: number,
    groupId: string | undefined,
    sendMsgUserUid: string,
    smsgId: string,
  ): Promise<ReadMessageResponse> {
    return this._client.postJSON<ReadMessageResponse>(`${this._pathPrefix}/readMessage`, {
      msgId: `READ-${generateId()}`,
      chatType,
      groupId,
      sendMsgUserUid,
      smsgId,
      userUid: session.userId,
    })
  }

  /**
   * 单聊消息免打扰
   * @link http://114.116.9.52:8301/doc.html#/default/消息类操作接口/singleMessagePromtUsingPOST
   *
   * @param friendUserUid 好友用户 ID
   * @param status 免打扰状态 1：免打扰；0：取消免打扰
   * @returns 单聊消息免打扰的响应
   */
  async singleMessagePromt(friendUserUid: EntityId, status: number): Promise<SingleMessagePromtResponse> {
    return this._client.postJSON<SingleMessagePromtResponse>(`${this._pathPrefix}/singleMessagePromt`, {
      friendUserUid,
      status,
      userUid: session.userId,
    })
  }

  /**
   * 群聊消息免打扰/关闭免打扰
   * @link http://114.116.9.52:8301/doc.html#/default/消息类操作接口/groupChatNoPromtUsingPOST
   *
   * @param groupId 群组 ID
   * @param status 免打扰状态 1：免打扰；0：取消免打扰
   * @returns 群聊消息免打扰/关闭免打扰的响应
   */
  async groupChatNoPromt(groupId: EntityId, status: number): Promise<GroupChatNoPromtResponse> {
    return this._client.postJSON<GroupChatNoPromtResponse>(`${this._pathPrefix}/groupChatNoPromt`, {
      groupId,
      status,
      userUid: session.userId,
    })
  }

  /**
   * 单聊消息置顶
   * @link http://114.116.9.52:8301/doc.html#/default/消息类操作接口/singleMessageTopUsingPOST
   *
   * @param friendUserUid 好用用户 ID
   * @param status 置顶状态 1：置顶；0：取消置顶
   * @returns 单聊消息置顶的响应
   */
  async singleMessageTop(friendUserUid: EntityId, status: number): Promise<SingleMessageTopResponse> {
    return this._client.postJSON<SingleMessageTopResponse>(`${this._pathPrefix}/singleMessageTop`, {
      friendUserUid,
      status,
      userUid: session.userId,
    })
  }

  /**
   * 群聊消息置顶/取消置顶
   * @link http://114.116.9.52:8301/doc.html#/default/消息类操作接口/groupChatTopUsingPOST
   *
   * @param groupId 群组 ID
   * @param status 置顶状态 1：置顶；0：取消置顶
   * @returns 群聊消息置顶/取消置顶的响应
   */
  async groupMsgTop(groupId: EntityId, status: number): Promise<GroupMsgTopResponse> {
    return this._client.postJSON<GroupMsgTopResponse>(`${this._pathPrefix}/groupMsgTop`, {
      groupId,
      status,
      userUid: session.userId,
    })
  }

  // 查询单聊消息记录
  findSingleMessage(params: FindSingleMessageParams): Promise<FindSingleMessageResult> {
    return this._client.postJSON(`${this._pathPrefix}/findSingleMessage`, { ...params, userUid: session.userId })
  }

  // 查询群聊消息记录
  findGroupMessage(params: FindGroupMessageParams): Promise<FindGroupMessageResult> {
    return this._client.postJSON(`${this._pathPrefix}/findGroupMessage`, { ...params, userUid: session.userId })
  }

  // 查询系统消息记录
  findServerMessage(params: FindServerMessageParams): Promise<FindSingleMessageResult> {
    return this._client.postJSON(`${this._pathPrefix}/findServerMessage`, { ...params, uid: session.userId })
  }

  // 查询消息记录
  findMessageList(params: LoadMessagePragmas): Promise<FindMessageResult> {
    const { endSMsgId, isThanMsgId, sMsgId, conversationId, pageNumber = 1, pageSize = 50 } = params
    const [type, targetId] = parseConversationId(conversationId)

    if (type === CONVERSATION_TYPE.GROUP) {
      return this.findGroupMessage({ groupId: targetId, isThanMsgId, sMsgId, pageNumber, pageSize })
    } else if (targetId === DEFAULT_FRIEND_ID.PAYMENT_NOTICE) {
      return this.findServerMessage({
        endSMsgId,
        fromUid: targetId,
        isThanMsgId,
        sMsgId,
        current: pageNumber,
        size: pageSize,
      })
    } else {
      return this.findSingleMessage({ endSMsgId, fromUid: targetId, isThanMsgId, sMsgId, pageNumber, pageSize })
    }
  }

  /**
   * 消息转发
   * @param params
   * @link http://120.46.129.18:8201/doc.html#/default/%E6%B6%88%E6%81%AF%E7%B1%BB%E6%93%8D%E4%BD%9C%E6%8E%A5%E5%8F%A3/messageForwardingUsingPOST
   * @returns
   */
  async messageForwarding(requestBody: Uint8Array, addHeaders: AddHeaders): Promise<{ sMsgId: [string][] }> {
    return this._client.postJSON(`${this._pathPrefix}/messageForwarding`, requestBody, undefined, addHeaders)
  }

  /**
   * 消息转发预检接口
   * @param params
   * @link http://120.46.129.18:8201/doc.html#/default/%E6%B6%88%E6%81%AF%E7%B1%BB%E6%93%8D%E4%BD%9C%E6%8E%A5%E5%8F%A3/messageForwardPrecheckUsingPOST
   * @returns
   */
  async messageForwardPreCheck(params: MessageForPreCheck): Promise<MessageForPreCheckRes[]> {
    return this._client.postJSON(`${this._pathPrefix}/messageForwardPrecheck`, { ...params, userUid: session.userId })
  }

  // 手动触发日志打捞
  messageLogSalvage() {
    return this._client.postJSON(`${this._pathPrefix}/sendOperationInstruction`, {
      operationType: "1",
      status: 1,
      userUidList: [session.userId],
    })
  }

  // 手动推送消息
  manualPushMessage(message: Uint8Array) {
    return this._client.postJSON(`${this._pathPrefix}/pushMsg`, message, undefined, {
      "Content-Type": "application/x-protobuf",
    })
  }

  // 所有消息已读
  readAllMessage(): Promise<boolean> {
    return this._client.postJSON(`${this._pathPrefix}/readAllMessage`, {
      userUid: session.userId,
    })
  }
}
