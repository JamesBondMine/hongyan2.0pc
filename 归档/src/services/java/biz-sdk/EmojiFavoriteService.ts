import { PaginationType } from "~/services/api"
import { session } from "~/session"
import { EntityId } from "~/utils"

import { BaseService, Client } from "../base"

export interface FavoriteEmojiItem {
  contentUrl: string
  height: number
  id: number
  isStickersSet: boolean
  size: number
  sort: number
  stickersKey: string
  thumbUrl: string
  updateTime: number
  userUid: number
  width: number
  name: string
}

export type ListResponse = {
  total: number
  current: number
  pages: number
  rows: FavoriteEmojiItem[]
}
export type UserInfoProps = {
  stickersKey: string
  userUid: string
  contentUrl: string
  thumbUrl: string
}

export type DeleteEmojiProps = {
  idList: Array<number>
  userUid: string
}
/**
 * @description 表情相关服务
 */
export class FavoriteEmojiService extends BaseService {
  /**
   * 构建群组服务
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "stickersCollect")
  }

  /**
   * 获取收藏表情包列表
   */
  async getFavoiteEmojiRequest(params?: PaginationType): Promise<ListResponse> {
    return this._client.get(`${this._pathPrefix}/findList`, { ...params, userUid: session.userId })
  }
  /**
   * 添加收藏表情包
   */
  async AddFavoiteEmojiRequest({ ...userInfo }: UserInfoProps): Promise<ListResponse> {
    return this._client.postJSON(`${this._pathPrefix}/add`, { ...userInfo })
  }
  /**
   * 移除收藏的表情包
   */
  async DeleteFavoiteEmojiRequest({ ...params }: DeleteEmojiProps): Promise<ListResponse> {
    return this._client.postJSON(`${this._pathPrefix}/remove`, { ...params })
  }
  /**
   * 添加收藏表情列表
   */
  async addEmojiList(
    userUid: EntityId,
    contentUrl: string,
    thumbUrl: string,
    height: number,
    width: number,
    size: number,
    stickersKey: string,
    id: number,
  ): Promise<ListResponse> {
    return this._client.postJSON(`${this._pathPrefix}/add`, {
      userUid,
      contentUrl,
      thumbUrl,
      height,
      width,
      size,
      stickersKey,
      id,
    })
  }
}
