import { cloneDeep } from "lodash"
import Storage from "store"

import { OssStorage } from "~/constant"
import {
  FileMessageType,
  ImageMessageType,
  Message,
  MessageSendFailedReason,
  MessageStatus,
  VideoMessageType,
} from "~/entities"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { ossClient } from "~/services/java/clients"
import { OSS_CONFIG_TYPE } from "~/services/java/oss-sdk/type"
import { getPublicKey } from "~/services/java/publicKey"
import { session } from "~/session"
import { messagesModule, updateMessage } from "~/StateManager"
import { getAPIBaseURL } from "~/utils/apiURL"
import { getFullAppVersion } from "~/utils/common"
import { customDispatchEvent, customEvents } from "~/utils/customDispatchEvent"
import { generateUniqueFileName } from "~/utils/files"
import { resendMessage } from "~/utils/message"

// 清空上传缓存
export function clearUploadFileCache() {
  if (window.__ELECTRON_CONTEXT_SYSTEM_REUPLOAD__) {
    window.__ELECTRON_CONTEXT_SYSTEM_REUPLOAD__.clearUploadFileCache()
  }
}

// 存入本地
async function saveUploadFile(params: { fileName: string; fileBuffer: ArrayBuffer }) {
  if (!window.__ELECTRON_CONTEXT_SYSTEM_REUPLOAD__) return ""

  try {
    return await window.__ELECTRON_CONTEXT_SYSTEM_REUPLOAD__.saveUploadFile({
      ...params,
      userId: session.userId,
    })
  } catch (error) {
    return ""
  }
}

// 上传文件
async function reUploadFile(params: ReUploadFileParamsType) {
  if (!window.__ELECTRON_CONTEXT_SYSTEM_REUPLOAD__) return

  try {
    return await window.__ELECTRON_CONTEXT_SYSTEM_REUPLOAD__.reUploadFile(params)
  } catch (error) {
    return
  }
}

// 缓存文件并返回本地路径
export async function saveFileToLocalPath(file: File) {
  if (!file) return

  try {
    // 读取文件为 ArrayBuffer 并发送到主进程
    const fileBuffer = await file.arrayBuffer()
    const fileName = file.name

    // 上传前存入本地
    return await saveUploadFile({ fileName, fileBuffer })
  } catch (e) {
    return
  }
}

// 更新消息状态
function updateMessgeStatus(message: Message, messageFailed: MessageStatus, uploadStatus?: FileUploadOrDownloadStatus) {
  const properties: any = { messageFailed }

  if (uploadStatus) {
    properties.body = { ...message.body, uploadStatus }
  }

  // 更新消息状态
  messagesModule.dispatch(
    updateMessage({
      id: message.id,
      conversationId: message.conversationId,
      properties,
    }),
  )
}

// dataUrl 转为 arrayBuffer
function dataURLToArrayBuffer(dataURL: string) {
  // 提取 Base64 内容
  const base64Str = dataURL.split(",")[1]
  const binaryString = atob(base64Str)
  const len = binaryString.length
  const buffer = new ArrayBuffer(len)
  const view = new Uint8Array(buffer)

  for (let i = 0; i < len; i++) {
    view[i] = binaryString.charCodeAt(i)
  }

  return buffer
}

// 绘制 canvas 图片
async function saveThumbnailToLocal(ele: HTMLImageElement | HTMLVideoElement) {
  try {
    // 设置目标宽度和高度
    const maxWidth = 400
    const maxHeight = 400

    let width = ele.width || (ele as HTMLVideoElement).videoWidth
    let height = ele.height || (ele as HTMLVideoElement).videoHeight

    // 根据比例调整图片大小
    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height)
      width = width * ratio
      height = height * ratio
    }

    // 创建一个 canvas 来绘制压缩后的图片
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    canvas.width = width
    canvas.height = height

    // 将图片绘制到 canvas 上
    ctx?.drawImage(ele, 0, 0, width, height)

    // 将 canvas 转换为 Data URL - 压缩质量设置为 0.8 (80%)
    const thumbnailURL = canvas.toDataURL("image/jpeg", 0.8)
    const fileBuffer = dataURLToArrayBuffer(thumbnailURL)
    const fileName = `${generateUniqueFileName()}.png`

    // 存入本地
    return await saveUploadFile({ fileName, fileBuffer })
  } catch (e) {
    return ""
  }
}

// 生成图片预览图
export function saveImageThumbnailToLocal(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.src = URL.createObjectURL(file)

    img.onload = () => {
      // 存入本地
      saveThumbnailToLocal(img)
        .then((res) => resolve(res))
        .catch((e) => resolve(""))

      // 释放 URL 和对象
      URL.revokeObjectURL(img.src)
    }

    img.onerror = (e) => {
      resolve("")
      // 释放 URL 和对象
      URL.revokeObjectURL(img.src)
    }
  })
}

// 生成视频首帧图片，并存入本地
export async function saveVideoThumbnailToLocal(file: File): Promise<string> {
  return new Promise((resolve) => {
    const video = document.createElement("video")
    video.preload = "metadata"
    video.src = URL.createObjectURL(file)

    video.onloadedmetadata = () => {
      video.currentTime = 1 // 设置时间为视频的第一帧
    }

    video.onseeked = () => {
      // 存入本地
      saveThumbnailToLocal(video)
        .then((res) => resolve(res))
        .catch((e) => resolve(""))

      // 释放 URL 和对象
      URL.revokeObjectURL(video.src)
    }

    video.onerror = (e) => {
      resolve("")
      // 释放 URL 和对象
      URL.revokeObjectURL(video.src)
    }
  })
}

// 根据不同存储类型，获取不同的参数
export function getUploadBucketName(configType: OSS_CONFIG_TYPE, configData: any) {
  switch (configType) {
    case OSS_CONFIG_TYPE.MINIO:
    case OSS_CONFIG_TYPE.ALIYUN:
    case OSS_CONFIG_TYPE.AWS:
    case OSS_CONFIG_TYPE.TENCENT:
      return configData.oss_config_bucket_name
    case OSS_CONFIG_TYPE.HUAWEI:
      return configData.oss_obs_bucket_name
    // case OSS_CONFIG_TYPE.CDNETWORKS:
    //   return configData.oss_config_bucket_name
  }
}

export function getUploadEndPoint(configType: OSS_CONFIG_TYPE, configData: any) {
  switch (configType) {
    case OSS_CONFIG_TYPE.MINIO:
    case OSS_CONFIG_TYPE.ALIYUN:
    case OSS_CONFIG_TYPE.AWS:
    case OSS_CONFIG_TYPE.TENCENT:
      return configData.oss_config_end_point
    case OSS_CONFIG_TYPE.HUAWEI:
      return configData.oss_obs_end_point
    // case OSS_CONFIG_TYPE.CDNETWORKS:
    //   return configData.oss_config_bucket_name
  }
}

export function getUploadRegionId(configType: OSS_CONFIG_TYPE, configData: any) {
  switch (configType) {
    case OSS_CONFIG_TYPE.MINIO:
    case OSS_CONFIG_TYPE.ALIYUN:
    case OSS_CONFIG_TYPE.AWS:
    case OSS_CONFIG_TYPE.TENCENT:
      return configData.oss_config_region_id
    case OSS_CONFIG_TYPE.HUAWEI:
      return ""
    // case OSS_CONFIG_TYPE.CDNETWORKS:
    //   return configData.oss_config_bucket_name
  }
}

// 使用主进程进行读取本地资源媒体类型文件重发
export async function reUploadLocalMedia(message: FileMessageType | VideoMessageType | ImageMessageType) {
  if (!window.__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE) return

  const localPath = message.body.localPath

  if (!localPath) return

  let uploadStatus

  if (message.type === "FILE") {
    uploadStatus = FileUploadOrDownloadStatus.PENDING
  }

  // 更新消息为发送中
  updateMessgeStatus(message, "SENDING", uploadStatus)

  try {
    // 获取配置上传类型
    const httpNetwork = Storage.get(OssStorage.HTTP_NETWORK)
    // 获取上传方式
    const ossConfigType = httpNetwork?.data.oss_config_type

    let stsConfig, publicKeyStr, baseURL, addHeaders

    if (ossConfigType === OSS_CONFIG_TYPE.MINIO) {
      // 本地上传获取对应配置
      publicKeyStr = await getPublicKey()
      baseURL = getAPIBaseURL("")
      addHeaders = {
        deviceType: session.deviceType,
        deviceUuid: session.deviceUuid,
        token: session.token,
        orgName: session.orgName,
        ztid: session.lineId,
        platform: session.platform,
        version: getFullAppVersion(),
        conid: session.corporateNum,
      }
    } else {
      // 更新 STSToken
      const stsRes = await ossClient.ossService.getSTSToken()
      stsConfig = stsRes?.credentials
    }

    // 触发主进程重新上传文件
    const uploadRes = await reUploadFile({
      stsConfig,
      ossConfigType,
      bucketName: getUploadBucketName(ossConfigType, httpNetwork.data),
      endPoint: getUploadEndPoint(ossConfigType, httpNetwork.data),
      regionId: getUploadRegionId(ossConfigType, httpNetwork.data),
      customDomainGet: httpNetwork.data?.oss_obs_custom_domain_get,
      customDomainPut: httpNetwork.data?.oss_obs_custom_domain_put,
      baseURL,
      publicKeyStr,
      tenantCode: session.tenantCode,
      addHeaders,
      localPath,
      thumbnailPath: message.body.thumbnailPath,
      userId: session.userId,
    })

    if (!uploadRes || !uploadRes.original) {
      if (message.type === "FILE") {
        uploadStatus = FileUploadOrDownloadStatus.FAILURE
      }

      // 更新消息为失败
      updateMessgeStatus(message, MessageSendFailedReason.NetWorkFailure, uploadStatus)

      return
    }

    // 上传成功，重发消息
    const { original, thumbnail } = uploadRes
    const { isIBlockMessage, messageFailed, ...otherMessage } = message
    const retryMessage = cloneDeep(otherMessage)

    if (retryMessage.type === "IMAGE") {
      // 预览图
      retryMessage.body.iImg = thumbnail
      retryMessage.body.thumbnailPath = thumbnail
      // 原图
      retryMessage.body.name = original
      retryMessage.body.path = original
    } else if (retryMessage.type === "VIDEO") {
      // 预览图
      retryMessage.body.cImg = thumbnail
      retryMessage.body.thumbnailPath = thumbnail
      // 视频地址
      retryMessage.body.name = original
      retryMessage.body.path = original
    } else if (retryMessage.type === "FILE") {
      retryMessage.body.path = original
      retryMessage.body.uploadStatus = FileUploadOrDownloadStatus.SUCCESS
    }

    resendMessage(retryMessage)
    customDispatchEvent(customEvents.SCROLL_TO_BOTTOM)
  } catch (error) {
    if (message.type === "FILE") {
      uploadStatus = FileUploadOrDownloadStatus.FAILURE
    }

    // 更新消息为失败
    updateMessgeStatus(message, MessageSendFailedReason.NetWorkFailure, uploadStatus)
  }
}
