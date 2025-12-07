import { BaseService, Client } from "~/services/java/base"
import {
  CreateHairGroupParams,
  getGroupHairMessageListResponse,
  GetGroupHairUserListResponseType,
  SendHairMessageParams,
} from "~/services/java/biz-sdk/type"
import { session } from "~/session"
import { PaginationType } from "~/utils/types"

/**
 * 群发助手服务
 */
export class GroupSendingService extends BaseService {
  /**
   * 构建群组成员服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "groupHair")
  }

  /**
   * 新建群发选择用户和标签后使用
   * @param params
   */
  async createHairGroup(params: CreateHairGroupParams): Promise<string> {
    return this._client.postJSON(`${this._pathPrefix}/createHairGroup`, { ...params, userUid: session.userId })
  }

  /**
   * 发送群发消息
   * @param params
   */
  async sendHairMessage(params: SendHairMessageParams): Promise<string> {
    return await this._client.postJSON(`${this._pathPrefix}/sendHairMessage`, { ...params, userUid: session.userId })
  }

  /**
   * 群发消息列表
   * @param params
   */
  async getGroupHairMessageList(params: PaginationType): Promise<getGroupHairMessageListResponse> {
    return this._client.postJSON(`${this._pathPrefix}/getMessageList`, { ...params, userUid: session.userId })
  }

  /**
   * 删除消息
   * @param taskId
   */
  async deleteHairMessage(taskId: string) {
    return this._client.postJSON(`${this._pathPrefix}/deleteHairMessage`, { taskId, userUid: session.userId })
  }

  /**
   * 查询群发组成员列表
   * @param params
   */
  async getGroupHairUserList(
    params: PaginationType & { taskId: string; labelId: string },
  ): Promise<GetGroupHairUserListResponseType> {
    return this._client.postJSON(`${this._pathPrefix}/getGroupHairUserList`, { ...params, userUid: session.userId })
  }

  async getGroupHairErrorUserList(
    params: PaginationType & { taskId: string; labelId: string },
  ): Promise<GetGroupHairUserListResponseType> {
    return this._client.postJSON(`${this._pathPrefix}/getGroupHairErrorUserList`, {
      ...params,
      userUid: session.userId,
    })
  }
}
