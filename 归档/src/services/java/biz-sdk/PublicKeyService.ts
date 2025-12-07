import { BaseService, Client } from "~/services/java/base"

/**
 * 上传文件的响应
 */
export type UploadResponse = {
  // 上传到的路径
  bucketName: string
  // 文件名
  fileName: string
  // 原文件名
  name: string
  // 文件大小
  size: number
  // 文件扩展名
  type: string
  // 完整路径
  uri: string
  // 完整 URL
  url: string
  // 封面完整路径
  videoFrameImageUri: string
  // 封面完整 URL
  videoFrameImageUrl: string
  //缩略图uri
  thumbnailUri: string
  publicKeyData: string
}

/**
 * 消息服务
 */
export class PublicKeyService extends BaseService {
  /**
   * 构建消息服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "publicKey")
  }

  /**
   * 获取公钥
   * @link http://114.116.9.52:8601/doc.html#/oss/密钥管理/getKeyUsingPOST
   *
   * @param path 上传到的路径
   * @returns 上传文件的响应
   */
  async getPublicKey(path: string): Promise<string> {
    return this._client.postJSON<string>(path)
  }
}
