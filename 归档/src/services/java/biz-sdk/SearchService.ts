import { BaseService, Client } from "~/services/java/base"

/**
 * 通过用户名获取用户信息的响应
 */
export type SearchUserByUserNameResponse =
  | {
      avatar: string
      nickname: string
      userName: string
      userUID: string
    }
  | undefined

/**
 * 搜索服务
 */
export class SearchService extends BaseService {
  /**
   * 构建搜索服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "search")
  }

  /**
   * 通过用户名获取用户信息
   * @link http://114.116.9.52:8301/doc.html#/default/搜索操作接口/searchUserByUserNameUsingGET
   *
   * @param userName 用户名
   * @returns 通过用户名获取用户信息的响应
   */
  async searchUserByUserName(userName: string): Promise<SearchUserByUserNameResponse> {
    return this._client.get<SearchUserByUserNameResponse>(`${this._pathPrefix}/v1_0_11/searchUserByUserName`, {
      userName,
    })
  }
}
