import { BaseService, Client } from "~/services/java/base"

/**
 * 鉴权服务
 */
export class AuthService extends BaseService {
  /**
   * 鉴权服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "user")
  }

  /**
   * 校验密码是否一致
   * @link http://114.116.9.52:8101/doc.html#/default/用户密码修改密码接口/checkUserPasswordUsingPOST
   *
   * @param encryptKey 加密密钥
   * @param password 密码
   * @param userUid 用户 ID
   * @returns 校验密码是否一致的响应
   */
  async checkUserPassword(encryptKey: string, password: string, userUid: string): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/checkUserPassword`, { userUid, encryptKey, password })
  }

  /**
   * 更新密码
   * @link http://114.116.9.52:8101/doc.html#/default/用户密码修改密码接口/resetUserPasswordUsingPOST
   *
   * @param encryptKey 加密密钥
   * @param password 密码
   * @param userUid 用户 ID
   * @returns 更新密码的响应
   */
  async resetPassword(encryptKey: string, password: string, userUid: string): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/resetPassword`, { userUid, encryptKey, password })
  }

  /**
   * 检查用户是否存在以及是否设置密码
   * @link http://114.116.9.52:8101/doc.html#/default/检查用户是否存在以及是否设置密码/account/checkUser
   *
   * @param encryptKey 加密密钥
   * @param nickName 	用户昵称
   * @returns 检查用户是否存在以及是否设置密码
   */
  async getUserpwd(
    encryptKey: string,
    nickName: string,
    loginType: number,
    loginInfo: string,
    areaCode: string,
    type?: number,
  ): Promise<boolean> {
    return this._client.postJSON<boolean>(`/account/checkUser`, {
      encryptKey,
      nickName,
      loginType,
      loginInfo,
      areaCode,
      type,
    })
  }
}
