import { omitBy } from "lodash"

import { BaseService, Client } from "~/services/java/base"
import { session } from "~/session"

/**
 * 用户服务
 */
export class UserService extends BaseService {
  /**
   * 构建用户服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "user")
  }

  /**
   * 设置用户安全码
   */
  saveDeviceSecurityCode(params: { encryptKey: string; securityCode: string }) {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/security/saveSecurityCode`, {
      ...params,
      userUid: session.userId,
    })
  }

  /**
   * 更新用户安全码
   */
  updateDeviceSecurityCode(params: { encryptKey: string; securityCode: string; originalSecurityCode: string }) {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/security/updateSecurityCode`, {
      ...params,
      userUid: session.userId,
    })
  }

  /**
   * 关闭用户安全码
   */
  closeDeviceSecurityCode(params: { encryptKey: string; originalSecurityCode?: string; password?: string }) {
    const omitParams = omitBy(params, (value) => !value)

    return this._client.postJSON<boolean>(`${this._pathPrefix}/security/closeSecurityCode`, {
      ...omitParams,
      userUid: session.userId,
    })
  }
}
