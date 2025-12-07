import type { AddHeaders } from "~/services/api"
import type { OnProgressFunction } from "~/services/api/callback"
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
}
export type GetIdResponse = string
export type ETag = {
  partNumber: number
  etag?: string
  tag?: string
}
export type MultiUploadResponse = { etag: string; partNumber: number }

export enum FileUploadOrDownloadStatus {
  SUCCESS = "SUCCESS",
  NOT_START = "NOT_START",
  FAILURE = "FAILURE",
  PENDING = "PENDING",
}

export type MultiUploadCompleteResponse = {
  bucketName?: string
  fileName?: string
  name: string // 文件名
  size: number
  thumbnailUri?: string
  thumbnailUrl?: string
  ext: string // 文件类型（后缀名）
  path?: string // 短连接（"/zim20230419/file/1a21260e946da28b29026855ff8fd104.dmg"）
  uri?: string // 短连接（"/zim20230419/file/1a21260e946da28b29026855ff8fd104.dmg"）
  url?: string // 长连接（"http://192.168.0.31:8601/file/download?uri=/zim20230419/file/1a21260e946da28b29026855ff8fd104.dmg"）
  localPath?: string // 带文件名的文件路径
  localPathWithoutFileName?: string // 不带文件名的文件路径
  // 当前进度
  progress?: number
  downloadStatus?: FileUploadOrDownloadStatus
  uploadStatus?: FileUploadOrDownloadStatus
  type?: string
  thumbnailPath?: string
}

/**
 * 消息服务
 */
export class FileService extends BaseService {
  /**
   * 构建消息服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "file")
  }

  /**
   * 上传文件
   * @link http://114.116.9.52:8301/doc.html#/default/文件管理/uploadFileUsingPOST
   *
   * @param path 上传到的路径
   * @param file 文件
   * @param onProgress 进度更新回调
   * @param addHeaders 额外添加的header
   * @returns 上传文件的响应
   */
  async upload(
    path: string,
    file: File,
    onProgress?: OnProgressFunction,
    addHeaders?: AddHeaders,
  ): Promise<UploadResponse> {
    return this._client.postForm<UploadResponse>(
      `${this._pathPrefix}/upload`,
      { bucketName: path, file },
      onProgress,
      addHeaders,
    )
  }

  /**
   * 分片上传获取 uploadId
   * @param path
   * @param fileUri
   * @param onProgress
   * @param addHeaders
   */

  async fileMultiGetId(path: string, fileUri: string, onProgress?: OnProgressFunction, addHeaders?: AddHeaders) {
    return this._client.postJSON<GetIdResponse>(
      `${this._pathPrefix}/multi/getId?bucketName=${path}&fileUri=${fileUri}`,
      {},
      onProgress,
      addHeaders,
    )
  }

  /**
   * 分片上传获取
   * @param path
   * @param fileUri
   * @param onProgress
   * @param addHeaders
   */

  async multiUpload({
    path,
    file,
    key,
    partNumber,
    uploadId,
    onProgress = () => {},
    addHeaders = {},
  }: {
    path: string
    file: File
    key: string
    partNumber: number
    uploadId: string
    onProgress?: OnProgressFunction
    addHeaders?: AddHeaders
  }) {
    return this._client.postForm<MultiUploadResponse>(
      `${this._pathPrefix}/multi/upload?bucketName=${path}&key=${key}&partNumber=${partNumber}&uploadId=${uploadId}`,
      {
        file,
      },
      onProgress,
      addHeaders,
    )
  }

  /**
   * 分片上传完成回调
   * @param path
   * @param eTagList
   * @param fileUri
   * @param uploadId
   * @param onProgress
   * @param addHeaders
   */
  async multiUploadComplete({
    path,
    eTagList,
    fileUri,
    uploadId,
    onProgress = () => {},
    addHeaders = {},
  }: {
    path: string
    eTagList: ETag[]
    fileUri: string
    uploadId: string
    onProgress?: OnProgressFunction
    addHeaders?: AddHeaders
  }) {
    return this._client.postJSON<MultiUploadCompleteResponse>(
      `${this._pathPrefix}/multi/complete`,
      {
        bucketName: path,
        eTagList,
        fileUri,
        uploadId,
      },
      onProgress,
      addHeaders,
    )
  }
}
