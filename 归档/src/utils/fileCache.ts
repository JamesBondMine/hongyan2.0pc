import { curryRight, flowRight, memoize } from "lodash"
import Storage from "store"

import { session } from "~/session"
import { fileUrlDecrypt } from "~/utils/encrypt"
import { canPlayVideo, getImageBlob, isLocalUrl, makeFileUrl, validImgAndGetImgInfo } from "~/utils/files"
import { nextTick, PromiseWithMaybe } from "~/utils/helper"

import { delayLogReport, LOG_TYPE } from "./logUpload"

//-----------------------------------------------------------------------
// 桌面端缓存规划文档地址：
// https://fcyufpb153.feishu.cn/wiki/YvKcwuDxZiXRIAkNcd9cYLHlnrb?fromScene=spaceOverview
//-----------------------------------------------------------------------
export enum FileCacheType {
  // 头像缓存
  AVATAR,
  // 图片缓存
  IMAGE,
  // 表情包表情
  STICKER,
  // 视频缓存
  MEDIA,
  // 文件缓存
  FILE,
}

export enum FileMIMEType {
  // image
  JPEG = "image/jpeg",
  JPG = "image/jpeg",
  JFIF = "image/jpeg",
  GIF = "image/gif",
  PNG = "image/png",
  TIFF = "image/tiff",
  TIF = "image/tiff",
  BMP = "image/bmp",
  WebP = "image/webp",
  SVG = "image/svg+xml",
  ICO = "image/x-icon",
  APNG = "image/apng",

  // video
  MP4 = "video/mp4", // 后缀名 .mp4
  MPEG = "video/mpeg", // 后缀名 .mpeg
  OGG = "video/ogg", // 后缀名 .ogg 或 .ogv
  OGV = "video/ogg", // 后缀名 .ogg 或 .ogv
  WebM = "video/webm", // 后缀名 .webm
  QuickTime = "video/quicktime", // 后缀名 .mov
  AVI = "video/x-msvideo", // 后缀名 .avi
  WMV = "video/x-ms-wmv", // 后缀名 .wmv
  FLV = "video/x-flv", // 后缀名 .flv
  MOV = "video/quicktime", // 后缀名 .mov
  RM = "video/x-ms-rm",
  RMVB = "video/x-ms-rmvb",
  MKV = "video/x-matroska",
  "3GP" = "video/3gpp", // 后缀名 .3gp
  "3G2" = "video/3gpp2", // 后缀名 .3g2
}

export interface FileCacheParams {
  userId: string // 当前用户的userId
  url: string // 未加密的url or 加密的url
  cacheType: FileCacheType
  groupId?: string // 有就传，拿不到就不传。
  data?: ArrayBufferLike // 如果url是加密的，saveFile的时候 data必传！！！
}

export const saveFile = (params: FileCacheParams) => {
  if (window.__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE) {
    // @ts-ignore
    window.__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE.saveFile(params)
  }
}

export const readFile = (params: FileCacheParams) => {
  if (window.__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE) {
    // @ts-ignore
    return window.__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE.readFile(params)
  }
}

export const saveFileFromNetwork = (params: FileCacheParams) => {
  if (window.__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE) {
    // @ts-ignore
    window.__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE.saveFileFromNetwork(params)
  }
}

export const cleanupAllCacheFile = () => {
  if (window.__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE) {
    // @ts-ignore
    window.__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE.cleanupAllCacheFile()
  }
}

// 解密缓存，避免重复解密同一图片
const decryptCache = new Map<string, Promise<Uint8Array | undefined>>()

// TODO: 这里用fp workflow设计可能稍微好一点？？
const imgDecrypt = async (url?: string): PromiseWithMaybe<Uint8Array> => {
  if (!url) return

  // 检查是否已有解密任务在进行中
  if (decryptCache.has(url)) {
    console.log("使用缓存的解密任务:", url.substring(0, 50) + "...")

    return await decryptCache.get(url)
  }

  // 创建解密任务并缓存
  const decryptTask = (async () => {
    try {
      console.log("开始解密图片:", url.substring(0, 50) + "...")
      const newImgData = await fileUrlDecrypt(url)

      if (!newImgData.length) {
        // 上报图片解密失败
        delayLogReport("图片解密失败", { url, message: "解密结果异常" }, LOG_TYPE.SHORT_CONNECT)

        return undefined
      }

      console.log("图片解密完成:", url.substring(0, 50) + "...")

      return newImgData
    } catch (error) {
      console.error("解密失败, error:", error)
      delayLogReport("图片解密失败", { url, error }, LOG_TYPE.SHORT_CONNECT)

      return undefined
    } finally {
      // 解密完成后，延迟清理缓存（避免内存泄漏）
      setTimeout(() => {
        decryptCache.delete(url)
      }, 30000) // 30秒后清理
    }
  })()

  decryptCache.set(url, decryptTask)

  return await decryptTask
}

const makeFileExtnameByUrl = (url: string): string => {
  if (!url) {
    return ""
  }

  const pathname = new URL(decodeURIComponent(url)).pathname

  return pathname.split(".").pop() || ""
}

const getFileMIMEType = (str: string): string => {
  if (!str) {
    return ""
  }

  const key = Object.keys(FileMIMEType).find((it) => str.includes(it.toLowerCase()))

  if (!key) {
    return ""
  }

  // @ts-ignore
  return FileMIMEType[key]
}
const getFileMIMETypeByUrl = flowRight(getFileMIMEType, makeFileExtnameByUrl)

//-----------------------------------------------------------------------
// 所有获取缓存文件可能的返回类型:
// Blob(blob:)、localFile(file:///)、 remoteUrl(http[s]://) 、 undefined 、 ""
//-----------------------------------------------------------------------
const getCacheFile = curryRight(
  async (url: string, fileType: FileCacheType, maybeEncrypted: boolean): PromiseWithMaybe<string> => {
    if (!url) return

    if (isLocalUrl(url)) {
      return url
    }

    const fileUrl = makeFileUrl(url)

    const userId = session.userId ?? Storage.get("CURRENT_USERID")
    const imageCacheFilepath = await readFile({
      userId,
      cacheType: fileType,
      url: fileUrl,
    })

    // 有缓存直接走缓存
    if (imageCacheFilepath) {
      return imageCacheFilepath
    }

    if (!maybeEncrypted) {
      // 未加密的直接返回访问url，异步存储
      nextTick(() => {
        saveFile({
          userId,
          url: fileUrl,
          cacheType: fileType,
        })
      })

      return fileUrl
    }

    const [isUnencrypted] =
      fileType === FileCacheType.MEDIA ? [await canPlayVideo(fileUrl)] : await validImgAndGetImgInfo(fileUrl)

    // 未加密的直接返回访问url，异步存储
    if (isUnencrypted) {
      nextTick(() => {
        saveFile({
          userId,
          url: fileUrl,
          cacheType: fileType,
        })
      })

      return fileUrl
    }

    // 剩下的就是加密的图片了，走解密逻辑
    const imageUrl = fileUrl.split("?")[0]
    const imgBuffer = await imgDecrypt(imageUrl)

    if (!imgBuffer) {
      // 图片根本不能加载
      return fileUrl
    }

    nextTick(() => {
      saveFile({
        userId,
        url: fileUrl,
        cacheType: fileType,
        data: imgBuffer.buffer as ArrayBufferLike,
      })
    })

    const fileMIMEType = getFileMIMETypeByUrl(imageUrl)
    const blob = new Blob([imgBuffer], { type: fileMIMEType })

    return URL.createObjectURL(blob)
  },
)

export const getCacheAvatarByUrl = getCacheFile(FileCacheType.AVATAR, true)
export const getCacheImgByUrl = getCacheFile(FileCacheType.IMAGE, true)

export const getCacheStickerByUrl = getCacheFile(FileCacheType.STICKER, false)
export const getCacheMediaByUrl = getCacheFile(FileCacheType.MEDIA, true)

export const getCacheFileByUrl = getCacheFile(FileCacheType.FILE, false)

export const preloadCacheFile = (url: string, fileType: string) => {
  if (!url) {
    return
  }

  if (!["VIDEO", "FILE"].includes(fileType)) {
    return
  }

  // 这里故意写成不等待promise的，别改
  if (fileType === "VIDEO") {
    getCacheMediaByUrl(url)
  }
  // 文件缓存暂时不做
  // else if (fileType === "FILE") {
  //   getCacheFileByUrl(url)
  // }
}

export const downloadCacheFile = (url: string, filename?: string) => {
  console.log("url", url)
  const link = document.createElement("a")
  link.href = url
  link.download = ""
  document.body.appendChild(link)

  link.addEventListener("click", (event) => {
    event.stopPropagation()
  })

  link.click()
  nextTick(() => {
    document.body.removeChild(link)
  })
}

// 逻辑是对的，但是不支持读本地的，先暂时留着，测试完了删，万一有解决方案可以现改
export const makeLocalImgToBlob = (url: string) => {
  if (!isLocalUrl(url)) {
    return
  }

  if (url.startsWith("blob:")) {
    // blob://
    return getImageBlob(url)
  } else {
    // file://
    return getImageBlob(url)
  }
}

export const memoPreloadCacheFile = memoize(preloadCacheFile)
