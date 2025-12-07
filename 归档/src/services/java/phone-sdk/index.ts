import { Client } from "~/services/java/base"
import { interceptorsRequest, interceptorsResponse } from "~/utils"

import { PhoneService } from "./PhoneService"

/**
 * 好友服务客户端
 *
 * @link http://114.116.9.52:8301/doc.html
 */
export class PhoneClient {
  /**
   * 文件服务
   */
  public readonly phone: PhoneService

  /**
   * 请求客户端
   */
  private readonly _client: Client

  /**
   * 构建业务服务客户端
   *
   * @param baseURL 地址前缀
   */
  constructor(baseURL: string) {
    this._client = new Client(baseURL, interceptorsResponse, interceptorsRequest)
    this.phone = new PhoneService(this._client)
  }
}
