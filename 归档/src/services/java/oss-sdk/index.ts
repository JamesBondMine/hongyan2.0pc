import { Client } from "~/services/java/base"
import { interceptorsRequest, interceptorsResponse } from "~/utils"

import { OssService } from "./OssService"

/**
 * Oss 客户端服务
 */
export class OssClient {
  /**
   * Oss 服务
   */
  public readonly ossService: OssService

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
    this.ossService = new OssService(this._client)
  }
}
