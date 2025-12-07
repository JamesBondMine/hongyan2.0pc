import { BaseService, Client } from "~/services/java/base"

export class HealthService extends BaseService {
  constructor(client: Client) {
    super(client, "")
  }

  /**
   * 健康资源监测
   * @param url 地址
   * @returns ok
   */

  async gethealth(url: string): Promise<{ data: string }> {
    return this._client.get(`${url}/health`)
  }
}
