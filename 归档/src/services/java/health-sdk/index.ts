import { Client } from "~/services/java/base"
import { interceptorsRequest, interceptorsResponse } from "~/utils"

import { HealthService } from "./HealthService"

/**
 * Oss 客户端服务
 */
export class HealthClient {
  /**
   * Oss 服务
   */
  public readonly healthService: HealthService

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
    this.healthService = new HealthService(this._client)
  }
}
