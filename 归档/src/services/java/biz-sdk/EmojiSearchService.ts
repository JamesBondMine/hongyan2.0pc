import { FavoriteEmojiItem } from "~/services/java/biz-sdk/EmojiFavoriteService"

import { BaseService, Client } from "../base"

export interface SearchEmojiItem {
  contentUrl: string
  fileName: string
  height: number
  id: number
  isDeleted: boolean
  isStickersSet: boolean
  name: string
  size: number
  sort: number
  stickersSetId: number
  thumbUrl: string
  type: number
  updateTime: number
  updateUserName: string
  width: number
}

export type ListResponse = {
  records: FavoriteEmojiItem[]
  total: number
  size: number
  current: number
  orders: []
  hitCount: boolean
  searchCount: boolean
  pages: number
}

/**
 * @description 表情相关服务
 */
export class SearchEmojiService extends BaseService {
  /**
   * 构建群组服务
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "stickers")
  }

  /**
   * 获取搜索表情包列表
   */
  async getSearchEmojiRequest(name: string, pageNumber: number, pageSize = 10): Promise<ListResponse> {
    return this._client.get(`${this._pathPrefix}/findList`, { name, pageNumber, pageSize })
  }
}
