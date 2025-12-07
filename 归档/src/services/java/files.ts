import type { UploadVideoFunction } from "~/services/api"
import { uploadMediaFile } from "~/utils"

/**
 * 上传视频
 *
 * @param file 视频文件
 * @param name 视频名称
 * @param onProgress 进度更新回调
 * @returns 视频信息
 */
export const uploadVideo: UploadVideoFunction = async (file, name, onProgress) => {
  const res = await uploadMediaFile({ file, name, onProgress })

  if (!res) return

  const { path, size } = res

  return { path, size }
}
