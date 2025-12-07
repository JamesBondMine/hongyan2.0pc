import { Client } from "~/services/java/base"
import { interceptorsRequest, interceptorsResponse } from "~/utils"

import { GroupingService } from "./GroupingService"
import { QuickApplicationsService } from "./QuickApplicationsService"

/**
 * 好友服务客户端
 *
 * @link http://114.116.9.52:8301/doc.html
 */
export class UserClient {
  /**
   * 分组服务
   */
  public readonly grouping: GroupingService

  public readonly quickApplications: QuickApplicationsService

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
    this.grouping = new GroupingService(this._client)
    this.quickApplications = new QuickApplicationsService(this._client)
  }
}
