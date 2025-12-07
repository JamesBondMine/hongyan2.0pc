import type { Client } from "./Client"

/**
 * 基础服务
 */
export class BaseService {
  /**
   * 请求客户端
   */
  protected readonly _client: Client

  /**
   * 路径前缀
   */
  protected readonly _pathPrefix: string

  /**
   * 构建基础服务
   *
   * @param client 请求客户端
   * @param name 服务名
   */
  constructor(client: Client, name: string) {
    this._client = client
    this._pathPrefix = `/${name}`
  }
}
