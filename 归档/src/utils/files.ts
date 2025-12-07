import { format } from "date-fns"
import { partial } from "filesize"
import heic2any from "heic2any"
import { t } from "i18next"
import md5 from "md5"
import Storage from "store"

import { ImgInfoDataType } from "~/App/View/ChatViewContent/ImgVideoMessageFragment"
import { FILE_TYPE, IMAGE_MESSAGE_LIMIT, OssStorage } from "~/constant"
import type { FileMessageObject, ImageMessageObject, VideoMessageObject } from "~/proto"
import { publicKey } from "~/services"
import { ImageInfo, OnProgressFunction } from "~/services/api"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { OSS_CONFIG_TYPE } from "~/services/java/oss-sdk/type"
import { session } from "~/session"
import { encryptFile, fileDecrypt } from "~/utils/encrypt"
import { Maybe, PromiseWithMaybe } from "~/utils/helper"

import { delayLogReport, LOG_TYPE } from "./logUpload"

// 生成随机文件名，包含用户id，保证唯一性
export const generateUniqueFileName = () => {
  return md5(session.userId + "" + new Date().getTime())
}

/**
 * 上传的文件 URL
 *
 * @param path 文件的路径
 * @returns 文件的 URL
 */
export const makeFileUrl = (path?: string) => {
  if (!path) return ""

  if (isLocalUrl(path)) {
    return path
  }

  const config = Storage.get(OssStorage.HTTP_NETWORK)
  const ossConfigType = config?.data?.oss_config_type as OSS_CONFIG_TYPE
  const isMinIo = ossConfigType === OSS_CONFIG_TYPE.MINIO

  // TODO: 暂时注释，后面可能改回来
  // if (isElectronEnvironment) {

  // 有一些 path 本身是携带 http 的，所以不需要进行合并
  if (path?.startsWith("http")) return path

  const http = Storage.get(OssStorage.HTTP_NETWORK)?.http

  if (isMinIo && http) {
    return `${http}${path}`
  }

  // 在解析图片地址时，不能单纯的以 isMinIo， 返回路径
  if (http) {
    return `${http}${path}`
  }

  return path

  // return isMinIo
  //   ? `${location.protocol === "https:" ? "https" : "http"}://${location.hostname}:${location.port}${path}`
  //   : path
}

/**
 * 格式化文件大小
 *
 * @param size 文件大小（字节）
 * @returns 文件大小文本
 */
export const formatFilesize = partial({ base: 2, standard: "jedec", round: 1 })

/**
 * 加载图片信息
 *
 * @param file 图片文件
 * @returns 图片信息
 */
export const loadImageInfo = async (file: File): Promise<ImageMessageObject> =>
  new Promise((resolve) => {
    const { size, name } = file
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const { width, height } = image
      resolve({
        type: "IMAGE",
        body: {
          path: name,
          iImg: url,
          name,
          size,
          width,
          height,
          thumbnailPath: url,
        },
      })
    }
    image.src = url
  })

/**
 * 将base64转换为file类型
 * @param base64URL
 */
export const getFileFromBase64 = (base64URL: string) => {
  const arr = base64URL.split(",")
  const mime = arr[0]?.match(/:(.*?);/)?.[1]
  const bstr = atob(arr[1])
  let n = bstr.length
  const u8arr = new Uint8Array(n)
  while (n) {
    n -= 1
    u8arr[n] = bstr.charCodeAt(n)
  }
  const fileName = generateUniqueFileName()

  return new File([u8arr], `${fileName}.png`, { type: mime })
}

/**
 * 获取当前视频的第一帧图片
 * @param video
 */
export const generateThumbnailPath = async (video: HTMLVideoElement) => {
  const { videoWidth: width, videoHeight: height } = video
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  canvas.width = width
  canvas.height = height
  ctx?.drawImage(video, 0, 0, width, height)
  const imagebase64 = canvas.toDataURL("image/png")
  const imgFile = getFileFromBase64(imagebase64)
  const videoUrl = URL.createObjectURL(imgFile)
  // const { CHAT_VIDEO } = generateFileName()
  const res = await uploadMediaFile({ file: imgFile })

  return res?.thumbnailUri || videoUrl || ""
}

/**
 * 获取文件上传的公钥和名称
 * @param file 文件
 * @param name 文件名称
 */
export const generateOsTokenAndName = async (file: File, name = "") => {
  // 这里的trim 和 Date.now 是为了防止有用户传 文件名为空格的文件时报错
  const formatName = name || `${Date.now()}`
  //公钥获取(为了获取缩略图的数据在uploadImage中)需要oss前缀
  const publicKeyStr = await publicKey.getPublicKey()

  return {
    publicKeyStr,
    formatName,
  }
}

/**
 * 上传文件最新接口
 * @param file 文件
 * @param name 上传路径名称，包含文件名
 * @param onProgress 进度更新回调函数
 */
export const uploadMediaFile = async ({
  file,
  name,
  uploadType,
  onProgress,
}: {
  file: File
  name?: string
  uploadType?: string
  onProgress?: OnProgressFunction
}) => {
  let uploadFile = file
  let uploadName = name || ""
  const fileName = generateFileName()

  // 上传入口处对视频或图片文件进行加密处理
  if (uploadType) {
    // 对指定类型文件使用AES加密
    uploadFile = await encryptFile(file)
    // @ts-ignore
    uploadName = `${fileName[uploadType]}/${uploadFile.name}`
  } else if (checkIsVideoType(file)) {
    // 对视频文件使用AES加密
    uploadFile = await encryptFile(file)
    uploadName = `${fileName.CHAT_VIDEO}/${uploadFile.name}`
  } else if (checkIsImageType(uploadFile)) {
    const isForceIdentifyFileType = forceIdentifyFileType(file)
    // 对图片文件使用AES加密
    uploadFile = await encryptFile(file, { needThumbnail: !isForceIdentifyFileType })
    uploadName = `${fileName.CHAT_IMAGE}/${uploadFile.name}`
  }

  try {
    // 需要oss前缀
    const res = await publicKey.uploadImage({
      file: uploadFile,
      name: uploadName,
      onProgress,
    })

    if (!res) return

    const { path, size, thumbnailUri } = res as ImageInfo

    return {
      path,
      size,
      thumbnailUri: thumbnailUri || path,
    }
  } catch (e: any) {
    delayLogReport(
      "上传失败",
      {
        attachContent: "触发方法 - uploadMediaFile",
        fileName: file?.name,
        fileSize: file?.size,
        fileType: file?.type,
        error: e,
      },
      LOG_TYPE.SHORT_CONNECT,
    )

    return
  }
}

/**
 * 加载视频信息
 *
 * @param file 视频文件
 * @returns 视频信息
 */
export const loadVideoInfo = async (file: File): Promise<VideoMessageObject> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement("video")
    video.preload = "auto"
    video.onloadeddata = async () => {
      const { videoWidth: width, videoHeight: height, duration: floatDuration } = video
      const duration = Math.ceil(floatDuration)
      const thumbnailPath = await generateThumbnailPath(video)

      resolve({
        type: "VIDEO",
        body: {
          name: "",
          path: "",
          thumbnailPath,
          cImg: thumbnailPath,
          duration,
          length: duration,
          width,
          height,
        },
      })
    }
    video.src = url
    video.onerror = () => {
      reject({ type: "error", message: t("暂不支持此类型视频发送") })
    }
  })

export const loadFileInfo = async (file: File): Promise<FileMessageObject> => {
  // @ts-ignore 这里在electron 环境下会拿到当前文件的文件路径
  const filePath = file?.path

  return new Promise((resolve) => {
    resolve({
      type: "FILE",
      body: {
        name: file.name, // 文件名
        size: file.size,
        localPath: filePath,
        localPathWithoutFileName: filePath?.split(file.name)[0],
        ext: file.name.split(".").pop() || FILE_TYPE.OTHER, // 当前进度
        progress: 0,
        uploadStatus: FileUploadOrDownloadStatus.PENDING,
      },
    })
  })
}

export const generateFileName = () => {
  const date = format(new Date(), "yyyyMMdd")
  const config = Storage.get(OssStorage.HTTP_NETWORK)
  const ossConfigType = config?.data?.oss_config_type as OSS_CONFIG_TYPE
  switch (ossConfigType) {
    case OSS_CONFIG_TYPE.ALIYUN:
    case OSS_CONFIG_TYPE.TENCENT:
    case OSS_CONFIG_TYPE.HUAWEI:
    case OSS_CONFIG_TYPE.CDNETWORKS:
      return {
        AVATAR: "avatar",
        AVATAR_GROUP: "avatar_group",
        CHAT_IMAGE: `chat/${date}/image`,
        CHAT_RADIO: `chat/${date}/voice/mp3`,
        CHAT_VIDEO: `chat/${date}/shortvideo`,
        CHAT_FILE: `chat/${date}/file`,
      }
    case OSS_CONFIG_TYPE.MINIO:
    default:
      return {
        AVATAR: "zim/avatar",
        AVATAR_GROUP: "zim/avatar_group",
        CHAT_IMAGE: `zim/chat/${date}/image`,
        CHAT_RADIO: `zim/chat/${date}/voice/mp3`,
        CHAT_VIDEO: `zim/chat/${date}/shortvideo`,
        CHAT_FILE: `zim/chat/${date}/file`,
      }
  }
}

// 生成上传文件路径
export const generateUploadFilePath = (fileType: string) => {
  const filePath = generateFileName()
  switch (fileType) {
    case "image":
      return filePath.CHAT_IMAGE
    case "video":
      return filePath.CHAT_VIDEO
    case "voice":
      return filePath.CHAT_RADIO
    default:
      return filePath.CHAT_FILE
  }
}

/**
 * 获取文件信息
 * @param {File} file - 文件对象
 *
 * @returns {Object} - 包含文件名、文件类型和文件大小的对象
 */
export const getFileInfo = (file: File) => {
  if (!file) {
    return {
      name: "",
      fileType: FILE_TYPE.OTHER,
      fileExtension: "",
      size: 0,
    }
  }

  const { name, type: contentType, size } = file
  const fileType = name.toLowerCase().split(".").pop() || FILE_TYPE.OTHER
  const type = contentType.toLowerCase().split("/", 1)[0]

  return {
    name,
    fileType,
    fileExtension: type,
    size,
  }
}

export const isImageOrVideo = (type: string) => {
  return type === "image" || type === "video"
}

export async function copyImageToClipboard(imageUrl: string) {
  // 复制不能走缓存，拿不到哈，暂时注释了，调用逻辑是对的，有其他方案可以直接改改更换
  // const cacheUrl = await getCacheImgByUrl(imageUrl)
  // console.log("copy image")
  // console.log(cacheUrl)
  //
  // if (cacheUrl && isLocalUrl(cacheUrl)) {
  //   const blob = await makeLocalImgToBlob(cacheUrl)
  //
  //   if (blob) {
  //     writeImageToClipboard(blob)
  //
  //     return
  //   }
  // }

  let imgUrl = imageUrl
  const status = await checkImgExists(makeFileUrl(imageUrl))

  if (!status) {
    const result = await fileDecrypt(makeFileUrl(imageUrl))

    if (result) {
      imgUrl = result
    }
  }

  fetch(imgUrl)
    .then((response) => response.blob())
    .then((blob) => {
      if (blob.type !== "image/png") {
        convertImageToPNG(blob, (pngBlob: Blob) => {
          writeImageToClipboard(pngBlob)
        })
      } else {
        writeImageToClipboard(blob)
      }
    })
    .catch((err) => console.error("下载图片失败", err))
}

// TODO: 未来换为 WebWorkers
const convertImageToPNG = (blob: Blob, callback: (blob: Blob) => void) => {
  const url = URL.createObjectURL(blob)

  const image = new Image()

  image.onload = () => {
    const canvas = document.createElement("canvas")
    canvas.width = image.width
    canvas.height = image.height

    const ctx = canvas.getContext("2d")
    ctx && ctx.drawImage(image, 0, 0)

    canvas.toBlob((pngBlob) => {
      pngBlob && callback(pngBlob)
      URL.revokeObjectURL(url)
    }, "image/png")
  }

  image.onerror = () => {
    console.error("无法加载图片")
  }
  image.src = url
}

const writeImageToClipboard = (blob: Blob) => {
  const clipboardItem = new ClipboardItem({ "image/png": blob })
  navigator.clipboard
    .write([clipboardItem])
    .then(() => console.log("图片已复制到剪贴板"))
    .catch((err) => console.error("复制到剪贴板时发生错误", err))
}

export const strTobuff = (): number[] => {
  const str = "XOR"
  const array = new Uint8Array(new ArrayBuffer(str.length))
  for (let i = 0, il = str.length; i < il; i++) {
    const value = str.charCodeAt(i)
    array[i] = value > 0xff ? 0x20 : value
  }
  const arrBuffer = new Uint8Array(array.buffer)

  return [...arrBuffer]
}

// 图片转二进制
// export const pictureBinary = async (file: File): Promise<number[]> => {
//   return new Promise((resolve, reject) => {
//     const fileReaderData = new FileReader()
//     fileReaderData.readAsArrayBuffer(file)
//     fileReaderData.onload = (data) => {
//       if (data?.target?.result) {
//         const { result } = data.target
//
//         if (typeof result === "string") {
//           reject("")
//
//           return
//         }
//
//         const arr = new Uint8Array(result)
//         const oldArr = [...arr]
//         // 取二进制数据的最后256个字节长度作为加密的key
//         const key = oldArr.slice(oldArr.length - 256, oldArr.length)
//         // 取二进制数据前128个字节长度作为要加密的数据
//         const bytes = encryptxor(oldArr.slice(0, 128), key)
//         // 把128个自己加过密的数据 替换原数据前128个字节长度的数据
//         const oldData = oldArr.slice(128)
//         const cryptographic_identity = strTobuff()
//         // 把加密标识 字符串转成二进制数据 并追加到原数据的最前面 这里的 标识 自定义 为  数组前3位  2 2 2
//         const newbytes = [...cryptographic_identity, ...bytes, ...oldData]
//
//         resolve(newbytes)
//       } else {
//         // 上报图片转换失败
//         delayLogReport(
//           "图片处理失败",
//           { fileName: file.name, fileType: file.type, file, stage: "图片转二进制失败" },
//           LOG_TYPE.SHORT_CONNECT,
//         )
//         resolve([])
//       }
//     }
//     fileReaderData.onerror = (err) => {
//       reject(err)
//     }
//   })
// }

// 将 blod 转 base64
// export const getImageBase64 = async (blob: Blob): Promise<string> => {
//   return new Promise((resolve) => {
//     const fileReaderData = new FileReader()
//     fileReaderData.readAsDataURL(blob)
//     fileReaderData.onload = (data) => {
//       const newBase64 = fileReaderData.result
//
//       if (typeof newBase64 === "string") {
//         resolve(newBase64)
//       } else {
//         resolve("")
//       }
//     }
//   })
// }

export const getImageSize = (url: string) => {
  return new Promise<ImgInfoDataType>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      resolve({ width: img.width, height: img.height, url: url })
      img.src = "" // 释放图片资源
    }
    img.onerror = () => {
      reject("loading image failed")
    }
    img.src = url
  })
}

export const getImageBlob = (url: string): PromiseWithMaybe<Blob> =>
  new Promise<Maybe<Blob>>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")
      canvas.width = img.width
      canvas.height = img.height
      ctx?.drawImage(img, 0, 0)
      canvas.toBlob((blob) => {
        resolve(blob)
        // clear
        ctx?.clearRect(0, 0, canvas.width, canvas.height)
      })
      // resolve({ width: img.width, height: img.height, url: url })
      img.src = "" // 释放图片资源
    }
    img.onerror = () => {
      reject("loading image failed")
    }
    img.src = url
  })

export const makeAspectRatioLayout = (width?: number, height?: number) => {
  if (!width || !height) {
    return {
      width: 0,
      height: 0,
    }
  }

  const maxWidth = IMAGE_MESSAGE_LIMIT.WIDTH.MAX
  const maxHeight = IMAGE_MESSAGE_LIMIT.HEIGHT.MAX

  if (width <= maxWidth && height <= maxHeight) {
    return { width, height }
  }

  const ruleRatio = maxWidth / maxHeight
  const aspectRatio = width / height
  let resizedWidth, resizedHeight

  if (aspectRatio > ruleRatio) {
    // 图片较宽，调整宽度并计算高度
    resizedWidth = maxWidth
    resizedHeight = maxWidth / aspectRatio
  } else {
    // 图片较高，调整高度并计算宽度
    resizedHeight = maxHeight
    resizedWidth = maxHeight * aspectRatio
  }

  return { width: resizedWidth, height: resizedHeight }
}

export const isLocalUrl = (url: string): boolean => {
  // 检查 Windows 路径，盘符 + \，如 C:\path
  const windowsPathRegex = /^[a-zA-Z]:\\/
  // 检查 macOS/Linux 路径，是否以 / 开头，表示根目录
  const unixPathRegex = /^\/([^/]|$)/

  return (
    url.startsWith("file://") ||
    url.startsWith("blob:") ||
    (!url.startsWith("/zim") && (windowsPathRegex.test(url) || unixPathRegex.test(url)))
  )
}

export const validImgAndGetImgInfo = async (
  url?: string,
): Promise<[isUnencrypted: boolean, imgInfoWithLayout?: ImgInfoDataType]> => {
  try {
    if (!url) {
      return [false, undefined]
    }

    const imgInfo = await getImageSize(url)

    return [true, imgInfo]
  } catch (error) {
    return [false, undefined]
  }
}

// 判断视频能否播放
export const canPlayVideo = (url: string) => {
  return new Promise((resolve) => {
    const video = document.createElement("video")
    video.src = url

    // 当视频可以播放时触发
    video.oncanplay = () => {
      resolve(true)
    }

    // 当视频加载错误时触发
    video.onerror = () => {
      resolve(false)
    }

    // 尝试加载视频
    video.load()
  })
}

// 将 base64 转 图片
export const Base64ImageBase = async (
  url: string,
): Promise<{
  url: string
  width: number
  height: number
}> =>
  new Promise((resolve) => {
    const fileReaderData = new Image()
    fileReaderData.src = url
    fileReaderData.onload = function (data) {
      resolve({
        url: url,
        width: fileReaderData.width,
        height: fileReaderData.height,
      })
    }
    fileReaderData.onerror = function (err) {
      resolve({
        url: "",
        width: 0,
        height: 0,
      })
    }
  })

// 判断图片url 是否 有效
export const checkImgExists = async (url: string): Promise<boolean> =>
  new Promise((resolve) => {
    const fileReaderData = new Image()
    fileReaderData.src = url
    fileReaderData.onload = (data) => {
      resolve(true)
    }
    fileReaderData.onerror = function (err) {
      resolve(false)
    }
  })

// 判断视频 url 是否 有效
export const checkVideoExists = async (url: string): Promise<boolean> =>
  new Promise((resolve) => {
    const videoElement = document.createElement("video")
    videoElement.src = url
    videoElement.onloadedmetadata = () => {
      resolve(true)
    }
    videoElement.onerror = () => {
      resolve(false)
    }
    // 触发加载
    videoElement.load()
  })

// base64 转 bold
export const base64ToBold = (base64Data: string): Blob => {
  let byteString

  if (base64Data.split(",")[0].indexOf("base64") >= 0) byteString = atob(base64Data.split(",")[1]) //base64 解码
  else {
    byteString = unescape(base64Data.split(",")[1])
  }

  const mimeString = base64Data.split(",")[0].split(":")[1].split(";")[0] //mime类型 -- image/png

  const ia = new Uint8Array(byteString.length) //创建视图
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i)
  }
  const blob = new Blob([ia], {
    type: mimeString,
  })

  return blob
}

// export const base64ToArrayBuffer = (base64: string): ArrayBufferLike => {
//   const binary_string = window.atob(base64.replace("data:", "").replace(/^.+,/, ""))
//   const len = binary_string.length
//   const bytes = new Uint8Array(len)
//   for (let i = 0; i < len; i++) {
//     bytes[i] = binary_string.charCodeAt(i)
//   }
//
//   return bytes.buffer
// }

// 判断图片是否为heic类型(估计后面会扩展)
export const onJudgeImageIsHeic = (heicFile: File) => {
  return heicFile.type === "image/heic" || heicFile.name.split(".").pop()?.toLocaleLowerCase() === "heic"
}

// 将HEIC文件转换为PNG文件
export async function convertHEICtoPNG(heicFile: File) {
  // 判断文件是否为heic文件，否则直接返回
  if (!onJudgeImageIsHeic(heicFile)) return heicFile

  try {
    const pngData = await heic2any({
      blob: new Blob([heicFile], { type: "image/heic" }),
      toType: "image/png",
    })
    const name = heicFile.name.split(".").shift() || new Date().getTime().toString()

    // 返回转换后的PNG文件
    return new File([pngData as BlobPart], name + ".png", { type: "image/png" })
  } catch (error) {
    console.error("转换失败:", error)

    return Promise.reject(error)
  }
}

// 判断是否为图片，有些图片 type 为空，需要用后缀名进行判断
export function checkIsImageType(file: File) {
  if (!file.type) {
    const fileSuffix = file.name.split(".").pop()

    if (!fileSuffix) return false

    return ["heic"].includes(fileSuffix)
  }

  return file.type.startsWith("image/")
}

// 判断是否为视频，有些视频 type 为空，需要用后缀名进行判断
export function checkIsVideoType(file: File) {
  if (!file.type) {
    const fileSuffix = file.name.split(".").pop()

    if (!fileSuffix) return false

    return ["flv", "rm", "rmvb"].includes(fileSuffix)
  }

  return file.type.startsWith("video/")
}

/**
 * 强制识别为文件的类型
 * @param file File 文件
 */
export function forceIdentifyFileType(file: File) {
  const fileSuffix = file.name.split(".").pop()

  if (!fileSuffix) return true

  return ["tiff"].includes(fileSuffix)
}

// 创建缩略图并返回新的 File 对象
export function generateImageThumbnail(file: File, maxWidth = 300, maxHeight = 300): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    // 当文件读取完成后，处理图片生成缩略图
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        // 创建一个 canvas 元素
        const canvas = document.createElement("canvas")
        const ctx = canvas.getContext("2d")

        // 计算缩放比例，保持原图的宽高比例
        let width = img.width
        let height = img.height

        if (width > maxWidth || height > maxHeight) {
          const scale = Math.min(maxWidth / width, maxHeight / height)
          width = width * scale
          height = height * scale
        }

        // 设置 canvas 尺寸
        canvas.width = width
        canvas.height = height

        // 绘制图片到 canvas 上
        ctx?.drawImage(img, 0, 0, width, height)

        // 通过 canvas.toBlob() 转换为 Blob 对象
        canvas.toBlob((blob) => {
          if (blob) {
            const fileName = generateUniqueFileName()
            // 使用 Blob 创建 File 对象
            const thumbnailFile = new File([blob], `${fileName}.png`, { type: "image/png" })
            resolve(thumbnailFile) // 返回新的 File 对象
          } else {
            reject(new Error("生成缩略图失败"))
          }
        }, "image/png")
      }
      // 加载失败
      img.onerror = (err) => reject(err)
      // 使用 base64 数据作为图片的源
      img.src = reader.result as string
    }

    // 开始读取文件
    reader.onerror = (err) => reject(err)
    reader.readAsDataURL(file)
  })
}

// 转为 base64 地址
// export function uint8ArrayToBase64Url(uint8Array: Uint8Array): Promise<string> {
//   return new Promise((resolve, reject) => {
//     const blob = new Blob([uint8Array])
//     const reader = new FileReader()
//     reader.onloadend = function () {
//       console.log(blob, reader)
//       const base64Url = reader.result // base64 数据 URL
//       resolve(base64Url as string)
//     }
//     reader.onerror = function (error) {
//       console.log(error)
//       reject(error)
//     }
//     // 读取 Blob 为 Data URL
//     reader.readAsDataURL(blob)
//   })
// }

// 使用流式处理，转为 base64 地址，避免大文件转换失败
// export async function uint8ArrayToBase64Url(uint8Array: Uint8Array): Promise<string> {
//   const blob = new Blob([uint8Array])
//   const reader = blob.stream().getReader()
//   const encoder = new TextEncoder()
//   let base64 = ""
//
//   const encodeChunk = async (chunk: Uint8Array) => {
//     base64 += btoa(String.fromCharCode(...chunk))
//   }
//
//   while (true) {
//     const { done, value } = await reader.read()
//
//     if (done) break
//
//     await encodeChunk(value)
//   }
//
//   return `data:application/octet-stream;base64,${base64}`
// }

// export function uint8ArrayToBase64Url(uint8Array: Uint8Array) {
//   const chunkSize = 65536
//   let binaryString = ""
//
//   for (let i = 0; i < uint8Array.length; i += chunkSize) {
//     const chunk = uint8Array.subarray(i, i + chunkSize)
//     binaryString += String.fromCharCode(...chunk)
//   }
//
//   console.log(binaryString)
//
//   const base64 = btoa(binaryString)
//
//   return `data:application/octet-stream;base64,${base64}`
// }

// export function renameApkIpaIfNeeded(f: File): File {
//   const name = f.name
//   let newName = name

//   if (/\.apk$/i.test(name)) {
//     newName = name.replace(/\.apk$/i, ".apk1")
//   } else if (/\.ipa$/i.test(name)) {
//     newName = name.replace(/\.ipa$/i, ".ipa1")
//   } else {
//     return f
//   }

//   if (/\.apk1$/i.test(name) || /\.ipa1$/i.test(name)) {
//     return f
//   }

//   return new File([f], newName, { type: "application/octet-stream", lastModified: f.lastModified })
// }

export function renameApkIpaFileIfNeeded(f: File): File {
  const name = f.name

  const m = name.match(/\.(apk|ipa)(\d+)?$/i)

  if (!m) return f

  if (m[2]) return f

  const newName = name.replace(/\.(apk|ipa)$/i, (ext) => ext + "1")

  if (newName === name) return f

  return new File([f], newName, {
    // type: "application/octet-stream",
    lastModified: f.lastModified,
  })
}

export function displayNameForStore(n: string | undefined): string {
  if (!n) return ""

  return n.replace(/\.(apk|ipa)1$/i, (_, ext: string) => `.${ext}`)
}

const RE_PLAIN = /\.(apk|ipa)$/i
const RE_DIGITS = /\.(apk|ipa)\d+$/i

export function displayApkIpaName(name: string): string {
  if (RE_DIGITS.test(name)) return name

  if (RE_PLAIN.test(name)) return name.replace(RE_PLAIN, (ext) => ext + "1")

  return name
}
