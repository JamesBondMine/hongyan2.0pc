import { EntityId } from "@reduxjs/toolkit"

import { BaseService, Client } from "~/services/java/base"
import { session } from "~/session"

export enum TagType {
  SINGLE = 1,
  GROUP = 2,
}
type TagParams = {
  // 标签id
  tagId: string
  // 会话好友id，或者群组id
  dialog: EntityId
  //标签名称
  tagName: string
  //标签类型：1单聊 2群聊
  tagType: TagType
  // 链接地址
  tagUrl: string
  // 是否应用内打开 0否 1是
  isInnerApp: number
  //标签所有者id
  // userUid: string
  // 标签图标
  // tagIcon: string
}
export type AddCustomLinkParams = Omit<TagParams, "tagId">
export type GetCustomLinkParams = Pick<TagParams, "dialog" | "tagType">
export type RemoveCustomLinkParams = Pick<TagParams, "dialog" | "tagType" | "tagId">
export type UpdateCustomLinkParams = Pick<TagParams, "dialog" | "tagType" | "tagId" | "isInnerApp"> &
  Partial<Pick<TagParams, "tagName" | "tagUrl">>
export type TagFromServer = {
  tagId: string
  tagName: string
  tagIcon: string
  tagUrl: string
  ownerUId: string
  isInnerApp: number
}
export type GetCustomLinkListResponse = {
  conversationTagVos: TagFromServer[]
  lastLineDateTime: string
  groupNotice: boolean
}
/*
 * 自定义链接服务
 */
export class CustomUrlService extends BaseService {
  /**
   * 构建搜索服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "tag")
  }

  /**
   * 添加链接
   * @link http://120.46.129.18:8201/doc.html#/default/%E6%A0%87%E7%AD%BE%E7%AE%A1%E7%90%86/addTagUsingPOST
   *
   * @returns
   * @param params
   */
  async addCustomLink(params: AddCustomLinkParams) {
    return this._client.postJSON(`${this._pathPrefix}/add`, {
      ...params,
      userUid: session.userId,
    })
  }
  /**
   * 查询链接列表
   * http://120.46.129.18:8201/doc.html#/default/%E6%A0%87%E7%AD%BE%E7%AE%A1%E7%90%86/tagListUsingPOST
   * @returns
   * @param params
   */
  async getCustomLinkList(params: GetCustomLinkParams): Promise<GetCustomLinkListResponse> {
    return this._client.postJSON(`${this._pathPrefix}/list`, {
      ...params,
      userUid: session.userId,
    })
  }
  /**
   * 删除链接
   * http://120.46.129.18:8201/doc.html#/default/%E6%A0%87%E7%AD%BE%E7%AE%A1%E7%90%86/delTagUsingPOST
   * @returns
   * @param params
   */
  async removeCustomLink(params: RemoveCustomLinkParams) {
    return this._client.postJSON(`${this._pathPrefix}/remove`, {
      ...params,
      userUid: session.userId,
    })
  }
  /**
   * 更新链接
   * http://120.46.129.18:8201/doc.html#/default/%E6%A0%87%E7%AD%BE%E7%AE%A1%E7%90%86/delTagUsingPOST
   * @returns
   * @param params
   */
  async updateCustomLink(params: UpdateCustomLinkParams) {
    return this._client.postJSON(`${this._pathPrefix}/update`, {
      ...params,
      userUid: session.userId,
    })
  }
}
