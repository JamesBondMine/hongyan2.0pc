import { BaseService, Client } from "~/services/java/base"

export type UpdateSensitiveParams = {
  pageNumber: number
  pageSize: number
  updateTime: string
}

export enum SensitiveStatus {
  NORMAL = 0, // 正常过滤
  DISABLED = 1, // 取消过滤
  SHOW_BE_DELETED = 2, // 需要删除（当前脱敏词已在服务端删除，需要客户端同步删除）
}

export interface SensitiveWordItem {
  id: number
  wordText: string
  sceneType: number // 应用场景，目前只有聊天类型,值为1, 后期可能会加 昵称、描述等类型
  filterType: number // 过滤类型， 目前只有文本类型, 值为1, 后期可能会加 图片等类型
  status: SensitiveStatus
  updateTime: string
}

export type ListResponse = {
  records: SensitiveWordItem[]
  total: number
  pages: number
  current: number
}

export interface FindNotUseItem {
  description: string
  id: number
  isDeleted: boolean
  name: string
  status: number
  thumbUrl: string
  updateTime: number
  updateUserName: string
}
export interface FindNotUseData {
  current: number
  pages: number
  rows: FindNotUseItem[]
  total: number
}

export type UpdateSensitiveResponse = {
  page: ListResponse
  updateTime: string
}

/**
 * 脱敏服务
 */
export class SensitiveService extends BaseService {
  constructor(client: Client) {
    super(client, "sensitive")
  }

  async updateSensitive(params: UpdateSensitiveParams): Promise<UpdateSensitiveResponse> {
    return this._client.postJSON(`${this._pathPrefix}/update`, params)
  }
  async updateSensitiveV2(params: UpdateSensitiveParams): Promise<UpdateSensitiveResponse> {
    return this._client.postJSON(`${this._pathPrefix}/v2/update`, params)
  }
}
