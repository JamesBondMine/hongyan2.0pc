import { EntityId } from "@reduxjs/toolkit"

import { QuickApplication } from "~/entities"
import { PaginationType } from "~/services/api/users"
import { BaseService, Client } from "~/services/java/base"

export type ListResponse = {
  currentPage: number
  items: QuickApplication[]
  pageSize: number
  pages: number
  totalCount: number
}

export type CreateParams<T extends boolean = false> = {
  avatar?: T extends true ? File : File | string
  url: string
  name: string
  password?: string
  isOpenPassword?: string
}

export type UpdateParams = {
  id: EntityId
  avatar: string
  url: string
  name: string
  oldPassword: string
  password?: string
  isOpenPassword: number
}
export class QuickApplicationsService extends BaseService {
  constructor(client: Client) {
    super(client, "quickApps")
  }

  // 查询快应用
  async list({ pageNumber, pageSize }: PaginationType): Promise<ListResponse> {
    return this._client.postJSON(`${this._pathPrefix}/selectQuickApps`, {
      pageNumber,
      pageSize,
    })
  }

  // 创建快应用
  async create({ avatar, url, name, password, isOpenPassword }: CreateParams): Promise<QuickApplication> {
    return this._client.postJSON(`${this._pathPrefix}/createQuickApp`, {
      qaAppPic: avatar,
      qaAppUrl: url,
      qaName: name,
      qaPwd: password,
      qaPwdOpen: isOpenPassword,
    })
  }
  // 删除快应用
  async deleted(id: EntityId): Promise<boolean> {
    return this._client.postJSON(`${this._pathPrefix}/deleteQuickApp`, {
      qaUuid: id,
    })
  }

  async detail(id: EntityId, password: string): Promise<QuickApplication> {
    return this._client.postJSON(`${this._pathPrefix}/getQuickAppById`, {
      qaUuid: id,
      qaPwd: password,
    })
  }

  async update({
    id,
    avatar,
    url,
    name,
    oldPassword,
    password,
    isOpenPassword,
  }: UpdateParams): Promise<QuickApplication> {
    return this._client.postJSON(`${this._pathPrefix}/updateQuickApp`, {
      qaUuid: id,
      qaAppPic: avatar,
      qaAppUrl: url,
      qaName: name,
      qaPwd: password,
      qaPwdBefore: oldPassword,
      qaPwdOpen: isOpenPassword,
    })
  }
}
