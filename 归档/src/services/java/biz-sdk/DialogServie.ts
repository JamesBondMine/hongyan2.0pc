import { IMChatMessage_MessageType, IMServerMessage_ServerMsgType } from "~/proto/im_message"
import { BaseService, Client, ResponseClientTime } from "~/services/java/base"
import { session } from "~/session"
import type { EntityId } from "~/utils"

type Freq = {
  freq: number
}

export enum DialogType {
  // 单聊
  FRIEND = 0,
  // 群聊
  GROUP = 1,
  //  群发助手
  GROUP_SENDING_ASSISTANT = 3,
  // 系统公告
  SYSTEM_ANNOUNCEMENT = 4,
  // 支付通知
  PAYMENT_NOTICE = 5,
}

export type MessageDialogHistory = {
  body: string
  ctype: number
  fromUid: string
  icon: string
  id: number
  isAck: number
  isEncry: number
  msgId: string
  mtype: IMChatMessage_MessageType
  nick: string
  referenceMsgId: string
  sendTime: number
  smsgId: string
  snapchat: number
  status: number
  toUid: string
}

export type PaymentNoticeDialogHistory = {
  id: number
  fromUid: string
  nick: string
  icon: string
  toUid: string
  messageBody: string
  sendTime: number
  smsgId: string
  smsgType: IMServerMessage_ServerMsgType
}

export type DialogItem = {
  avatar: string
  dialogTime: number
  dialogType: DialogType
  dnd: boolean
  remarks: string
  peerUid: string
  pinnedTime: number
  unReadCount: number
  delFlag: 0 | 1 // 增量更新会有次字段返回 0:正常；1:删除
  userName: string
  messageDialogHistory?: MessageDialogHistory | PaymentNoticeDialogHistory
  readTag: number
}

export type GetDialogsPagedResult = {
  /**
   * 当前页码
   */
  currentPage: number
  /**
   * 数据项
   */
  items: DialogItem[]
  /**
   * 每页条数
   */
  pageSize: number
  /**
   * 总页数
   */
  pages: number
  /**
   * 总数量
   */
  totalCount: number
  /**
   * 总数量
   */
  unReadTotalCount: number
}

export type ReadTagListItemType = {
  dialogType: number
  peerUid: string
  readTag: number
  latestSMsgId?: string
}

export class DialogService extends BaseService {
  constructor(client: Client) {
    super(client, "dialogs")
  }

  /**
   * 获取会话列表
   * @link http://114.116.9.52:8301/doc.html#/default/会话管理/getDialogsPagedUsingPOST
   * @param pageNumber  起始页(从1开始)
   * @param pageSize    每页数据大小
   * @param pageStart   起始索引(从0开始)
   * @param userUid     用户ID
   * @param lastSyncTime 增量更新
   */
  async getDialogsPaged(
    pageNumber: number,
    pageSize: number,
    pageStart: number,
    userUid: EntityId,
    lastSyncTime?: number,
  ): Promise<ResponseClientTime<GetDialogsPagedResult>> {
    return this._client.postJSON(`${this._pathPrefix}/getDialogsPaged`, {
      pageNumber,
      pageSize,
      pageStart,
      userUid,
      IS_RETURN_CLIENT_TIME: true,
      lastSyncTime,
    })
  }

  /**
   * 删除会话
   * @link http://114.116.9.52:8301/doc.html#/default/会话管理/delDialogUsingPOST
   * @param dialogType 会话类型，单聊为0/群聊为1
   * @param peerUid 会话方用户ID/群组ID
   * @param userUid 用户ID
   * @param readTag 0正常；1标为未读
   */
  async delDialog(dialogType: number, peerUid: EntityId): Promise<boolean> {
    return this._client.postJSON(`${this._pathPrefix}/delDialog`, { dialogType, peerUid, userUid: session.userId })
  }

  async queryScheduleDialog(dialogType: number, peerUid: EntityId): Promise<Freq> {
    return this._client.postJSON(`/schedule/query`, { dialogType, peerUid, userUid: session.userId })
  }

  async setScheduleDialog(dialogType: number, freq: number, peerUid: EntityId): Promise<boolean> {
    return this._client.postJSON(`/schedule/setDeletion`, { dialogType, peerUid, freq, userUid: session.userId })
  }

  // 添加群发助手
  async addGroupAssistantDialog(): Promise<boolean> {
    return this._client.postJSON(`/dialogs/addGroupAssistantDialog`, { userUid: session.userId })
  }

  // 标记会话未读状态
  setDialogReadTag(params: {
    dialogType: number
    peerUid: string
    readTag: number
    latestSMsgId?: string
  }): Promise<boolean> {
    return this._client.postJSON(`${this._pathPrefix}/setReadTag`, {
      userUid: session.userId,
      ...params,
    })
  }

  // 批量更新会话未读状态
  batchSetReadTag(readTagList: ReadTagListItemType[]): Promise<boolean> {
    return this._client.postJSON(`${this._pathPrefix}/batchSetReadTag`, {
      userUid: session.userId,
      readTagList,
    })
  }
}
