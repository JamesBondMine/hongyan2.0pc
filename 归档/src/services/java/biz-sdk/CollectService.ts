import type { IMChatMessage_MessageType } from "~/proto/im_message"
import { BaseService, Client } from "~/services/java/base"
import { session } from "~/session"
import type { EntityId } from "~/utils"

/**
 * 单个收藏item
 */
export type CollectItem = {
  body: string
  collectId: EntityId
  ctype: number
  fromUid: number
  icon: string
  mtype: IMChatMessage_MessageType
  nick: string
  createTime: string
  smsgId: EntityId
  sendTime: string
}

/**
 * 查询收藏列表的响应
 */
export type CollectListResponse = {
  currentPage: number
  items: CollectItem[]
  pageSize: number
  pages: number
  totalCount: number
}

export type ChatCollectType =
  | "SINGLE_CHAT"
  | "GROUP_CHAT"
  | "OPEN_CHAT"
  | "GROUP_HAIR"
  | "SYSTEM_NOTICE"
  | "SERVER_MESSAGE"

/**
 * 添加收藏的响应
 */
export type SaveCollectBody = {
  chatType: ChatCollectType
  smsgId: EntityId
}

/**
 * 删除收藏的响应
 */
export type DeleteCollectBody = {
  collectId: EntityId
}

/**
 * 收藏服务
 */
export class CollectService extends BaseService {
  /**
   * 构建群组成员服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "collect")
  }

  /**
   * 查询收藏列表
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/%E6%94%B6%E8%97%8F%E6%93%8D%E4%BD%9C%E6%8E%A5%E5%8F%A3/pageListUsingPOST
   *
   * @returns 查询收藏列表的响应
   */
  async queryCollectList(): Promise<CollectListResponse> {
    return this._client.postJSON<CollectListResponse>(`${this._pathPrefix}/pageList`, {
      userUid: session.userId,
      pageSize: 100,
    })
  }

  /**
   * 添加收藏
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/%E6%94%B6%E8%97%8F%E6%93%8D%E4%BD%9C%E6%8E%A5%E5%8F%A3/saveUsingPOST
   *
   * @param chatType 必传 聊天类型,可用值:SINGLE_CHAT,GROUP_CHAT,OPEN_CHAT,GROUP_HAIR,SYSTEM_NOTICE,SERVER_MESSAGE
   * @param smsgId 必传 消息ID
   * @param userUid 必传 用户ID
   * @returns 添加收藏的响应
   */
  async saveCollect(chatType: ChatCollectType, smsgId: EntityId): Promise<unknown> {
    return this._client.postJSON<unknown>(`${this._pathPrefix}/save`, {
      chatType,
      smsgId,
      userUid: session.userId,
    })
  }

  /**
   * 删除收藏
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/%E6%94%B6%E8%97%8F%E6%93%8D%E4%BD%9C%E6%8E%A5%E5%8F%A3/deleteUsingPOST
   *
   * @param collectId 必传 要删除的本条收藏ID
   * @param userUid 必传 用户ID
   * @returns 删除收藏的响应
   */
  async deleteCollect(collectId: EntityId): Promise<unknown> {
    return this._client.postJSON<unknown>(`${this._pathPrefix}/delete`, {
      collectId,
      userUid: session.userId,
    })
  }
}
