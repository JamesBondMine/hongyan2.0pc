import type { OnProgressFunction } from "./callback"

/**
 * 图片信息
 */
export type ImageInfo = {
  path: string
  size: number
  thumbnailUri: string
}

/**
 * 视频信息
 */
export type VideoInfo = {
  path: string
  size: number
}

/**
 * 上传图片的函数
 *
 * @param file 图片文件
 * @param onProgress 进度更新回调
 * @returns 图片信息
 */
export type UploadImageFunction = (file: File, onProgress?: OnProgressFunction) => Promise<ImageInfo>

/**
 * 上传视频的函数
 *
 * @param file 视频文件
 * @param onProgress 进度更新回调
 * @returns 视频信息
 */
export type UploadVideoFunction = (
  file: File,
  name: string,
  onProgress?: OnProgressFunction,
) => Promise<VideoInfo | undefined>
