import { ETag, MultiUploadCompleteResponse } from "~/services/java/biz-sdk/FileService"

import type { OnProgressFunction } from "./callback"

/**
 * 获取公钥的函数
 *
 *
 * @returns 公钥信息
 */
export type GetPublicKeyFunction = () => Promise<string>

/**
 * 用户名注册的函数
 *
 * @param source 需要加密的值
 * @returns 获取到的加密值
 */
export type PublicKeyEncryptFunction = (source: string) => Promise<string>

/**
 * 返回缩略图所需要的参数
 */

export type AddHeaders = Record<string, string>

export type UploadImageParams = {
  file: File
  name?: string
  onProgress?: OnProgressFunction
  addHeaders?: AddHeaders
}
type MultiGetIdResponse = {
  uploadId: string
  md5Name: string
  bucketName: string
  osToken: string
}
/**
 * 上传图片的函数
 *
 * @param file 图片文件
 * @param onProgress 进度更新回调
 * @param addHeaders 返回缩略图所需要的参数
 * @returns 图片信息
 */
export type MultiGetIdFunction = (
  file: File,
  fileType: string,
  onProgress?: OnProgressFunction,
  addHeaders?: AddHeaders,
) => Promise<MultiGetIdResponse>

/**
 * 分片上传
 */
export type MultiUploadFn = (
  uploadId: string,
  bucketName: string,
  osFileName: string,
  partNumber: number,
  file: File,
  osToken: string,
) => Promise<{ partNumberFromSever: number; etag: string }>

/**
 * 分片上传完成
 */
export type MultiUploadCompleteFn = (
  uploadId: string,
  bucketName: string,
  osFileName: string,
  osToken: string,
  eTagList: ETag[],
) => Promise<MultiUploadCompleteResponse>
