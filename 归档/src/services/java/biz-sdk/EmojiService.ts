import { FavoriteEmojiItem } from "~/services/java/biz-sdk/EmojiFavoriteService"
import { session } from "~/session"
import { getSettingsDatabase } from "~/thunks"
import { EntityId } from "~/utils"

import { BaseService, Client } from "../base"

import { FindNotUseData } from "./SensitiveService"

export interface EmojiItem {
  coverFile: string
  description: string
  id: number
  name: string
  stickersList: FavoriteEmojiItem[]
  thumbUrl: string
  rows: Array<EmojiItem>
}
export type StickersList = {
  contentUrl: string
  fileName: string
  height: number
  id: number
  isStickersSet: boolean
  name: string
  size: number
  thumbUrl: string
  width: number
}

export type EmojiListResponse = Array<EmojiItem>
export type EmojiItemType = {
  description: string
  id: number
  name: string
  stickersList: FavoriteEmojiItem[]
  thumbUrl: string
}

/**
 * @description 表情相关服务
 */
export class EmojiService extends BaseService {
  /**
   * 构建群组服务
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "stickersSet")
  }

  /**
   * 获取表情包列表
   */
  async getUserUseRequest(userId: EntityId): Promise<EmojiListResponse> {
    return this._client.get(`${this._pathPrefix}/findYetUseList`, { userUid: userId })
  }
  /**
   * 获取表情包列表 - 用户未下载的表情包
   */
  async getfindNotUseList(userUid: EntityId): Promise<FindNotUseData> {
    return this._client.get(`${this._pathPrefix}/findNotUseList`, { userUid })
  }

  /**
   * 获取表情包列表 - 用户正在使用的表情包列表
   */
  async getfindYetUseList(userUid: EntityId): Promise<EmojiListResponse> {
    // const res = await getSettingsDatabase()?.getById("conversationListUpdateTime")
    const lastUpdateTime = undefined

    return this._client.get(`${this._pathPrefix}/findYetUseList`, { userUid, lastUpdateTime })
  }
  /**
   * 获取表情包列表 - 获取表情包表情详情
   */
  async getgetInfo(userUid: EntityId, stickersSetId: EntityId): Promise<EmojiItemType> {
    return this._client.get(`${this._pathPrefix}/getInfo`, { userUid, stickersSetId })
  }
  /**
   * 根据表情ID查询表情包 - 当前有效的唯一表情包
   */
  async getInfoByStickersId(userUid: EntityId, stickersId: EntityId): Promise<EmojiListResponse> {
    return this._client.get(`${this._pathPrefix}/getInfoByStickersId`, { userUid, stickersId })
  }
  /**
   * 添加表情包
   */
  async addEmoji(userUid: EntityId, stickersSetId: EntityId): Promise<boolean> {
    return this._client.postJSON(`${this._pathPrefix}/add`, { userUid, stickersSetId })
  }

  async removeStickers(stickersSetId: number) {
    return this._client.postJSON(`${this._pathPrefix}/remove`, { userUid: session.userId, stickersSetId })
  }
}
