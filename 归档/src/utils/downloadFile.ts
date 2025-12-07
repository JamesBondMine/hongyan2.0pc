import { fileDecrypt } from "~/utils/encrypt"
import { downloadCacheFile } from "~/utils/fileCache"

import { checkImgExists, checkVideoExists, displayNameForStore, isLocalUrl, makeFileUrl } from "./files"
import { rawCopyCacheFile, rawDownloadFile } from "./systemConfig"

// 根据地址后缀判断是否为视频
const isVideoByUrlSuffix = (urlHrefName: string) => /\.(mp4|avi|mov|mkv|flv|rm|rmvb|wmv)$/i.test(urlHrefName)

// 根据地址后缀判断是否为图片
const isImageByUrlSuffix = (urlHrefName: string) => /\.(jpg|jpeg|png|gif|bmp|webp|tiff)$/i.test(urlHrefName)

// 将 blob URL 转换为 Base64 字符串
const blobUrlToBase64 = async (blobUrl: string): Promise<string> => {
  const res = await fetch(blobUrl)
  const arrayBuffer = await res.arrayBuffer()
  const uint8Array = new Uint8Array(arrayBuffer)

  // 转换为 Base64（大文件分块处理避免栈溢出）
  let binary = ""
  const chunkSize = 0x8000 // 32KB chunks
  for (let i = 0; i < uint8Array.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, Array.from(uint8Array.subarray(i, i + chunkSize)))
  }

  return btoa(binary)
}

/**
 *
 * @param url 图片的 URL
 * @param filename 要保存的文件名
 */
export const downloadFile = async (url: string, filename?: string, blob?: boolean) => {
  // 解密
  let name = filename
  const urlSrc = makeFileUrl(url)
  console.log("处理后的 URL:", urlSrc)

  // 过滤路径中的地址参数
  const urlHrefName = decodeURIComponent(urlSrc).includes("?") ? decodeURIComponent(urlSrc).split("?")[0] : urlSrc
  // 是否为视频
  const isVideo = isVideoByUrlSuffix(urlHrefName)
  // 是否为图片
  const isImage = isImageByUrlSuffix(urlHrefName)
  const defaultName = isVideo ? "video" : isImage ? "image" : ""
  console.log("文件类型 - isVideo:", isVideo, "isImage:", isImage)

  if (!name) {
    name = urlSrc.split("/").pop()
    const urlParams = name && decodeURIComponent(name)

    if (urlParams?.includes("?")) {
      name = urlParams.split("?")[0]
    }

    console.log("从URL提取的文件名:", name)
  }

  const suggestedName = displayNameForStore(name || defaultName)

  // 处理本地缓存文件
  if (isLocalUrl(url)) {
    const payload: { url: string; suggestedName?: string; data?: ArrayBuffer } = {
      url,
      suggestedName,
    }

    if (url.startsWith("blob:")) {
      const res = await fetch(url)
      payload.data = await res.arrayBuffer()
    }

    rawCopyCacheFile(payload)

    return
  }

  // blob 模式使用浏览器原生下载
  if (blob) {
    console.log("进入 blob 下载模式")
    const link = document.createElement("a")
    link.href = url
    link.download = name || defaultName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    console.log("======== downloadFile 结束（blob下载） ========")

    return
  }

  // 常规下载模式
  console.log("进入常规下载模式")
  let src = urlSrc
  let blobFile: string | null = null

  // 检查文件是否需要解密
  console.log("检查文件是否需要解密...")
  const status = isVideo ? await checkVideoExists(urlSrc) : isImage ? await checkImgExists(urlSrc) : true
  console.log("文件状态检查结果:", status)

  if (!status) {
    // 文件需要解密
    console.log("文件需要解密，开始解密...")
    const fileUrl = await fileDecrypt(urlSrc)

    if (fileUrl) {
      src = fileUrl
      blobFile = fileUrl
      console.log("文件解密成功")
    } else {
      console.log("文件解密失败")

      return
    }
  } else {
    console.log("文件无需解密")
  }

  const finalUrl = decodeURIComponent(src).includes("?") ? decodeURIComponent(src).split("?")[0] : src
  const finalFilename = displayNameForStore(name) || defaultName

  console.log("准备下载文件")
  console.log("最终下载 URL:", finalUrl)
  console.log("最终文件名:", finalFilename)

  try {
    // 如果是 blob URL，需要转换为 Base64
    if (finalUrl.startsWith("blob:")) {
      console.log("检测到 blob URL，转换为 Base64")
      const base64 = await blobUrlToBase64(finalUrl)
      console.log("Base64 编码长度:", base64.length, "字符")

      await rawDownloadFile({
        url: finalUrl,
        filename: finalFilename,
        dataBase64: base64,
      })

      console.log("✓ blob 文件下载完成")
    } else {
      // 普通 URL 直接下载
      await rawDownloadFile({
        url: finalUrl,
        filename: finalFilename,
      })

      console.log("✓ 文件下载完成")
    }
  } catch (error) {
    console.error("✗ 文件下载失败:", error)
  } finally {
    // 清理 blob URL
    if (blobFile) {
      URL.revokeObjectURL(blobFile)
      console.log("blob URL 已清理")
    }

    console.log("======== downloadFile 结束 ========")
  }
}
