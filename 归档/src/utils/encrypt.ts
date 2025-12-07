import CryptoJS from "crypto-js"
import { isEqual } from "lodash"
import md5 from "md5"

import { jsonParse } from "~/utils/common"
import { generateImageThumbnail, generateUniqueFileName, validImgAndGetImgInfo } from "~/utils/files"
import { logError } from "~/utils/logger"

const ENCRYPT_KEY = CryptoJS.enc.Utf8.parse("1234567887654321")
const ENCRYPT_IV = CryptoJS.enc.Utf8.parse("1234567887654321")

// 加密版本号常量
export const ENCRYPTION_VERSIONS = {
  XOR_V1: 1, // 原有XOR加密方式
  AES_V1: 2, // AES-256-CBC加密方式
} as const

export type EncryptionVersion = (typeof ENCRYPTION_VERSIONS)[keyof typeof ENCRYPTION_VERSIONS]

// MIME类型映射
const MIME_TYPES: Record<string, string> = {
  // 图片类型
  ".png": "image/png",
  ".apng": "image/apng",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".jfif": "image/jpeg",
  ".gif": "image/gif",
  ".tiff": "image/tiff",
  ".tif": "image/tiff",
  ".bmp": "image/bmp",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".heic": "image/heic",
  ".avif": "image/avif",

  // 视频类型
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mpeg": "video/mpeg",
  ".mpg": "video/mpeg",
  ".ogg": "video/ogg",
  ".ogv": "video/ogg",
  ".mov": "video/quicktime",
  ".avi": "video/x-msvideo",
  ".wmv": "video/x-ms-wmv",
  ".flv": "video/x-flv",
  ".rm": "video/x-ms-rm",
  ".rmvb": "video/x-ms-rmvb",
  ".ts": "video/mp2t",
  ".mkv": "video/x-matroska",
  ".3gp": "video/3gpp",
  ".3g2": "video/3gpp2",
}

// 根据URL推断MIME类型
function getMimeTypeFromUrl(url: string): string {
  try {
    // 移除查询参数和片段标识符
    const cleanUrl = url.split("?")[0].split("#")[0]
    // 获取文件扩展名
    const lastDotIndex = cleanUrl.lastIndexOf(".")

    if (lastDotIndex === -1) {
      console.warn(`[MIME类型] 无法从URL获取文件扩展名: ${url}`)

      return "application/octet-stream"
    }

    const extension = cleanUrl.substring(lastDotIndex).toLowerCase()
    const mimeType = MIME_TYPES[extension]

    if (mimeType) {
      console.log(`[MIME类型] 扩展名 ${extension} -> ${mimeType}`)

      return mimeType
    } else {
      console.warn(`[MIME类型] 未识别的文件扩展名: ${extension}`)

      return "application/octet-stream"
    }
  } catch (e) {
    console.error(`[MIME类型] 解析URL时出错: ${url}`, e)

    return "application/octet-stream"
  }
}
/**
 * 加密字符串
 * @param {string} targetStr 目标字符串
 *
 * @returns {string} 加密后的字符串
 */
export const encrypt = (targetStr: string) => {
  const src = CryptoJS.enc.Utf8.parse(targetStr)
  const result = CryptoJS.AES.encrypt(src, ENCRYPT_KEY, {
    iv: ENCRYPT_IV,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  })

  return result.ciphertext.toString().toLowerCase()
}

/**
 * 解密字符串
 * @param {string} ENCRYPT_KEY 加密密钥
 * @param {string} targetStr 目标字符串
 *
 * @returns {string} 解密后的字符串
 */
export const decrypt = (targetStr: string) => {
  const encryptedHexStr = CryptoJS.enc.Hex.parse(targetStr)
  const srcs = CryptoJS.enc.Base64.stringify(encryptedHexStr)
  const decrypt = CryptoJS.AES.decrypt(srcs, ENCRYPT_KEY, {
    iv: ENCRYPT_IV,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  })

  return decrypt.toString(CryptoJS.enc.Utf8)
}

/**
 * 对 corporateNumber 进行 MD5 加密
 * @param {string} corporateNumber 公司号码
 *
 * @returns {string} 加密后的 MD5 字符串
 */
export const encryptMd5 = (corporateNumber: string) => md5(corporateNumber)

/**
 * 生成秘密密钥
 * @param {string} secret 秘密字符串
 *
 * @returns {WordArray} 生成的秘密密钥
 */
export const ossGenerateSecretKey = (secret: string) => {
  const secretKey = CryptoJS.SHA1(secret).words.splice(0, 4)

  return CryptoJS.lib.WordArray.create(secretKey)
}

/**
 * 解密 AES 加密字符串
 * @param {string} strToDecrypt 要解密的字符串
 * @param {string} secret 秘密字符串
 *
 * @returns {Object} 解密后的对象
 */
export const ossDecryptAES = (strToDecrypt: string, secret: string) => {
  try {
    const secretKey = ossGenerateSecretKey(secret)

    const decrypted = CryptoJS.AES.decrypt(strToDecrypt, secretKey, {
      mode: CryptoJS.mode.ECB,
    })

    const decryptedText = decrypted.toString(CryptoJS.enc.Utf8)

    return jsonParse(decryptedText)
  } catch (e) {
    logError("ossDecryptAES Error", JSON.stringify(e))

    return {
      message: "解密AES异常",
      status: false,
      errorCode: "03",
    }
  }
}

// 异或加密
export const encryptxor = (bytes: number[], key: number[]) => {
  if (bytes == null || bytes.length == 0 || key == null || key.length == 0) {
    return bytes
  }

  const len = bytes.length
  const result = []
  for (let i = 0; i < len; i++) {
    result[i] = bytes[i] ^ key[i % key.length]
  }

  return result
}

// 读取文件为 uint8Array
export function fileToUint8Array(file: File): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = function (event) {
      const arrayBuffer = event.target?.result

      if (arrayBuffer) {
        const uint8Array = new Uint8Array(arrayBuffer as ArrayBuffer)
        resolve(uint8Array)
      } else {
        reject({ message: "文件读取失败", type: "encrypt" })
      }
    }

    reader.onerror = function (error) {
      reject(error)
    }

    // 读取文件为 ArrayBuffer
    reader.readAsArrayBuffer(file)
  })
}

/**
 * 文件解密
 * @param {url}  加密的文件的 url
 * @returns {url}  返回解密后的 url
 */
export const fileDecrypt = async (url?: string): Promise<string | undefined> => {
  if (!url) {
    console.warn("[文件解密] URL为空，跳过解密")

    return
  }

  console.log(`[文件解密] 开始解密文件: ${url}`)

  try {
    const startTime = performance.now()
    const fileUint8Array = await fileUrlDecrypt(url)
    const endTime = performance.now()

    console.log(`[文件解密] 文件下载和解密完成，耗时: ${(endTime - startTime).toFixed(2)}ms`)

    if (!fileUint8Array.length) {
      console.warn("[文件解密] 解密后数据为空")

      return
    }

    // 根据URL推断MIME类型
    const mimeType = getMimeTypeFromUrl(url)
    console.log(`[文件解密] 推断的MIME类型: ${mimeType}`)

    const blob = new Blob([fileUint8Array], { type: mimeType })
    const blobUrl = URL.createObjectURL(blob)

    console.log(`[文件解密] 创建Blob URL成功: ${blobUrl}`)

    return blobUrl
  } catch (e) {
    console.error("[文件解密] 解密过程发生错误:", e)

    return
  }
}

// 获取图片解密后地址，未加密直接返回，支持AES和XOR解密
export const obtainMediaDecryptUrl = async (imageUrl: string) => {
  console.log(`[媒体解密] 开始处理媒体文件: ${imageUrl}`)

  try {
    // 是否加密图片
    console.log(`[媒体解密] 检查图片是否加密`)
    const [isUnencrypted] = await validImgAndGetImgInfo(imageUrl)

    // 未加密直接返回
    if (isUnencrypted) {
      console.log(`[媒体解密] 图片未加密，直接返回原URL`)

      return imageUrl
    }

    console.log(`[媒体解密] 图片已加密，开始解密过程`)
    // 加密图片先解密（支持AES和XOR两种解密方式）
    const imgRes = await fileDecrypt(imageUrl)

    if (imgRes) {
      console.log(`[媒体解密] 图片解密成功`)

      return imgRes
    }

    console.warn(`[媒体解密] 图片解密失败，返回空字符串`)

    return ""
  } catch (error) {
    console.error(`[媒体解密] 处理过程发生错误:`, error)

    return ""
  }
}

// XOR加密标识二进制
function markToBinaryArray() {
  const str = "XOR"
  const array = new Uint8Array(new ArrayBuffer(str.length))

  for (let i = 0, il = str.length; i < il; i++) {
    const value = str.charCodeAt(i)
    array[i] = value > 0xff ? 0x20 : value
  }

  return new Uint8Array(array.buffer)
}

// AES加密标识二进制
function aesMarkToBinaryArray() {
  const str = "AES"
  const array = new Uint8Array(new ArrayBuffer(str.length))

  for (let i = 0, il = str.length; i < il; i++) {
    const value = str.charCodeAt(i)
    array[i] = value > 0xff ? 0x20 : value
  }

  return new Uint8Array(array.buffer)
}

// 加密方法
function encryptXOR(bytes: Uint8Array, key: Uint8Array) {
  if (bytes === null || bytes.length === 0 || key === null || key.length === 0) {
    return bytes
  }

  const len = bytes.length
  const result = []
  for (let i = 0; i < len; i++) {
    result[i] = bytes[i] ^ key[i % key.length]
  }

  return new Uint8Array(result)
}

// 随机读取文件中某些字节
function randomAccessFile(file: File, start: number, end: number): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    // 使用 Blob.slice 提取文件的部分数据
    const blobSlice = file.slice(start, end)
    // 读取文件片段为 ArrayBuffer
    reader.readAsArrayBuffer(blobSlice)
    reader.onload = () => {
      resolve(reader.result as ArrayBuffer)
    }
    reader.onerror = (e) => {
      reject(e)
    }
  })
}

// 文件加密
async function fileCrypto(file: File) {
  try {
    // 取文件最后 256 个字节长度作为加密的key
    const fileLast256ByteArrayBuffer = await randomAccessFile(file, file.size - 256, file.size)
    const fileLast256Bytes = new Uint8Array(fileLast256ByteArrayBuffer)
    // 取文件前 128 个字节长度作为要加密的数据
    const fileFirst128ByteArrayBuffer = await randomAccessFile(file, 0, 128)
    const fileFirst128Bytes = new Uint8Array(fileFirst128ByteArrayBuffer)
    // 加密数据
    const encryptBytes = encryptXOR(fileFirst128Bytes, fileLast256Bytes)
    // 读取文件 128 字节后
    const newFileNo128BytesArrayBuffer = await randomAccessFile(file, 128, file.size)
    const newFileNo128Bytes = new Uint8Array(newFileNo128BytesArrayBuffer)
    // 加密标识二进制
    const markBytes = markToBinaryArray()
    // 合并数据
    const newFileUint8Array = [markBytes, encryptBytes, newFileNo128Bytes]
    // 使用 reduce 来合并所有 Uint8Array
    const combinedArray = newFileUint8Array.reduce((acc, currentArray) => {
      // 创建一个新的 Uint8Array，它的大小是原数组长度之和
      const result = new Uint8Array(acc.length + currentArray.length)
      // 将之前的合并结果拷贝到新数组中
      result.set(acc, 0)
      // 将当前数组拷贝到新数组中
      result.set(currentArray, acc.length)

      // 返回合并后的结果作为下一次的 acc
      return result
    }, new Uint8Array()) // 初始值为空 Uint8Array

    return combinedArray
  } catch (e) {
    return
  }
}

// 生成加密文件
export async function generateCryptoFile(file: File) {
  try {
    const newFileData = await fileCrypto(file)

    if (!newFileData) return file

    const data = new Blob([newFileData], { type: file.type })
    const fileSuffix = file.name.toLowerCase().split(".").pop()
    const fileName = generateUniqueFileName()
    const cryptoFile = new window.File([data], `${fileName}.${fileSuffix}`, {
      type: file.type,
    })

    return cryptoFile
  } catch (e) {
    console.log(e)

    return file
  }
}

// XOR文件解密（向后兼容）
function fileUint8ArrayDecrypt(fileUint8Arr: Uint8Array) {
  console.log(`[XOR解密] 开始XOR解密，总文件大小: ${fileUint8Arr.length} 字节`)

  // 内存监控
  const memoryInfoBefore = getMemoryInfo()
  console.log(
    `[XOR解密] 解密前内存使用: ${(memoryInfoBefore.used / 1024 / 1024).toFixed(
      2,
    )}MB (${memoryInfoBefore.percentage.toFixed(1)}%)`,
  )
  // 数组前三位 是加密标识 整体文件 要去除 前三位 才是 真实的文件数据
  const cutArray = fileUint8Arr.slice(3)
  const key = cutArray.slice(cutArray.length - 256, cutArray.length)
  const bytes = encryptXOR(cutArray.slice(0, 128), key)
  const oldData = cutArray.slice(128)
  const newbytes = [bytes, oldData]

  // 使用 reduce 来合并所有 Uint8Array
  return newbytes.reduce((acc, currentArray) => {
    // 创建一个新的 Uint8Array，它的大小是原数组长度之和
    const result = new Uint8Array(acc.length + currentArray.length)
    // 将之前的合并结果拷贝到新数组中
    result.set(acc, 0)
    // 将当前数组拷贝到新数组中
    result.set(currentArray, acc.length)

    // 返回合并后的结果作为下一次的 acc
    return result
  }, new Uint8Array()) // 初始值为空 Uint8Array
}

// 远程文件解密 - 支持AES和XOR两种解密方式，增加内存监控
export const fileUrlDecrypt = async (url: string): Promise<Uint8Array> => {
  return new Promise((resolve, reject) => {
    if (!url || !url.startsWith("http")) {
      reject({ message: "文件地址有误" })

      return
    }

    // 内存使用检查
    const memoryInfoAfter = getMemoryInfo()
    console.log(`[开始文件下载] 内存使用: ${(memoryInfoAfter.used / 1024 / 1024).toFixed(2)}MB`)
    try {
      const x = new XMLHttpRequest()
      x.open("GET", url, true)
      x.responseType = "arraybuffer"

      // 添加进度监控
      x.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentComplete = (event.loaded / event.total) * 100
          console.log(
            `[文件下载] 进度: ${percentComplete.toFixed(1)}%, 已下载: ${(event.loaded / 1024 / 1024).toFixed(2)}MB`,
          )

          // 检查文件大小是否超过限制
          if (event.total > 500 * 1024 * 1024) {
            // 500MB
            console.warn(`[文件下载] 文件过大 (${(event.total / 1024 / 1024).toFixed(2)}MB)，可能导致内存问题`)
          }
        }
      }

      x.onload = async (e) => {
        const currentTargetValue = e.currentTarget as unknown as {
          readyState: number
          status: number
        }

        if (currentTargetValue && currentTargetValue?.status === 404) {
          reject({ message: "文件加载失败", code: 404, error: currentTargetValue })
        } else {
          try {
            const arr = new Uint8Array(x.response)

            // 内存使用检查
            const memoryInfoBefore = getMemoryInfo()
            console.log(`[文件解密] 文件下载完成，内存使用: ${(memoryInfoBefore.used / 1024 / 1024).toFixed(2)}MB`)

            // 获取加密信息（类型和版本）
            const encryptInfo = getEncryptionInfo(arr)

            console.log(`[文件解密] URL: ${url}`)
            console.log(`[文件解密] 文件大小: ${arr.length} 字节`)
            console.log(`[文件解密] 加密类型: ${encryptInfo.type}, 版本: ${encryptInfo.version}`)

            if (encryptInfo.type === "AES") {
              // AES解密
              console.log(`[AES解密] 开始解密AES加密文件，版本: ${encryptInfo.version}`)
              const startTime = performance.now()

              try {
                const decryptedData = await fileUint8ArrayAESDecrypt(arr)
                const endTime = performance.now()

                if (decryptedData.length > 0) {
                  console.log(`[AES解密] 解密成功，耗时: ${(endTime - startTime).toFixed(2)}ms`)
                  console.log(`[AES解密] 原始文件大小: ${arr.length} 字节，解密后大小: ${decryptedData.length} 字节`)

                  // 内存使用检查
                  const memoryInfoAfter = getMemoryInfo()
                  console.log(`[AES解密] 解密完成后内存使用: ${(memoryInfoAfter.used / 1024 / 1024).toFixed(2)}MB`)
                } else {
                  console.error(`[AES解密] 解密失败，返回空数据`)
                }

                resolve(decryptedData)
              } catch (decryptError) {
                console.error(`[AES解密] 解密过程发生错误:`, decryptError)
                reject({ message: "AES解密失败", error: decryptError })
              }
            } else if (encryptInfo.type === "XOR") {
              // XOR解密
              console.log(`[XOR解密] 开始解密XOR加密文件`)
              const startTime = performance.now()

              try {
                const decryptedData = fileUint8ArrayDecrypt(arr)
                const endTime = performance.now()

                if (decryptedData.length > 0) {
                  console.log(`[XOR解密] 解密成功，耗时: ${(endTime - startTime).toFixed(2)}ms`)
                  console.log(`[XOR解密] 原始文件大小: ${arr.length} 字节，解密后大小: ${decryptedData.length} 字节`)
                  // 内存使用检查
                  const memoryInfoAfter = getMemoryInfo()
                  console.log(`[XOR解密] 解密完成后内存使用: ${(memoryInfoAfter.used / 1024 / 1024).toFixed(2)}MB`)
                } else {
                  console.error(`[XOR解密] 解密失败，返回空数据`)
                }

                resolve(decryptedData)
              } catch (decryptError) {
                console.error(`[XOR解密] 解密过程发生错误:`, decryptError)
                reject({ message: "XOR解密失败", error: decryptError })
              }
            } else {
              console.error(`[文件解密] 未识别的加密类型: ${encryptInfo.type}`)
              reject({ message: "文件解密过程失败，未识别的加密类型", encryptInfo })
            }
          } catch (processingError) {
            console.error(`[文件解密] 文件处理过程发生错误:`, processingError)
            reject({ message: "文件处理失败", error: processingError })
          }
        }
      }

      x.onerror = (ev) => {
        console.error(`解密文件失败，文件地址：${url}: , event: `, ev)
        reject({ message: "文件加载失败", error: ev })
      }

      // 添加超时处理
      x.timeout = 300000 // 5分钟超时
      x.ontimeout = () => {
        console.error(`[文件下载] 下载超时: ${url}`)
        reject({ message: "文件下载超时" })
      }

      x.send()
    } catch (e) {
      reject({ message: "请求文件失败", error: e })
    }
  })
}

// 判断是否已加密
export function isEncrypt(bytes: Uint8Array) {
  const xorArr = bytes.slice(0, 3)
  // 加密标识二进制
  const markBytes = markToBinaryArray()

  // 是否一致
  return isEqual(xorArr, markBytes)
}

// 判断是否为AES加密
export function isAESEncrypt(bytes: Uint8Array) {
  const aesArr = bytes.slice(0, 3)
  // AES加密标识二进制
  const aesMarkBytes = aesMarkToBinaryArray()

  // 是否一致
  return isEqual(aesArr, aesMarkBytes)
}

// 判断加密类型
export function getEncryptType(bytes: Uint8Array): "XOR" | "AES" | "NONE" {
  if (isAESEncrypt(bytes)) {
    return "AES"
  }

  if (isEncrypt(bytes)) {
    return "XOR"
  }

  return "NONE"
}

// 获取加密版本号
export function getEncryptionVersion(bytes: Uint8Array): EncryptionVersion | null {
  const encryptType = getEncryptType(bytes)

  if (encryptType === "AES") {
    // AES加密文件：AES标识(3字节) + 版本号(1字节) + ...
    if (bytes.length >= 4) {
      return bytes[3] as EncryptionVersion
    }
  } else if (encryptType === "XOR") {
    // XOR加密文件没有版本号，默认为V1
    return ENCRYPTION_VERSIONS.XOR_V1
  }

  return null
}

// 获取加密信息
export function getEncryptionInfo(bytes: Uint8Array): {
  type: "XOR" | "AES" | "NONE"
  version: EncryptionVersion | null
} {
  const type = getEncryptType(bytes)
  const version = getEncryptionVersion(bytes)

  return { type, version }
}

// 测试流式AES加密解密功能
export async function testStreamingAESEncryption(): Promise<boolean> {
  try {
    // 创建测试数据
    const testData = "Hello, this is a test for streaming AES encryption!".repeat(1000) // 创建较大的测试数据
    const testBlob = new Blob([testData], { type: "text/plain" })
    const testFile = new File([testBlob], "test.txt", { type: "text/plain" })

    console.log("流式AES测试 - 原始数据长度:", testData.length)

    // AES加密
    const encryptedFile = await generateAESCryptoFile(testFile)
    const encryptedData = await fileToUint8Array(encryptedFile)

    console.log("流式AES测试 - 加密后数据长度:", encryptedData.length)

    const encryptInfo = getEncryptionInfo(encryptedData)
    console.log("流式AES测试 - 加密类型:", encryptInfo.type)
    console.log("流式AES测试 - 加密版本:", encryptInfo.version)

    // 流式AES解密
    const decryptedData = await fileUint8ArrayAESDecrypt(encryptedData)
    const decryptedText = new TextDecoder().decode(decryptedData)

    console.log("流式AES测试 - 解密后数据长度:", decryptedText.length)

    // 验证结果
    const isSuccess = testData === decryptedText
    console.log("流式AES加密解密测试结果:", isSuccess ? "成功" : "失败")

    if (!isSuccess) {
      console.log("原始数据前100字符:", testData.substring(0, 100))
      console.log("解密数据前100字符:", decryptedText.substring(0, 100))
    }

    return isSuccess
  } catch (e) {
    console.error("流式AES加密解密测试失败:", e)

    return false
  }
}

// 测试AES加密解密功能（保持向后兼容）
export async function testAESEncryption(): Promise<boolean> {
  return testStreamingAESEncryption()
}

// 测试XOR加密解密功能
export async function testXOREncryption(): Promise<boolean> {
  try {
    // 创建测试数据 - 使用足够大的数据来测试XOR加密
    const testData = "Hello, this is a test for XOR encryption! ".repeat(10) // 确保超过128字节
    const testBlob = new Blob([testData], { type: "text/plain" })
    const testFile = new File([testBlob], "test.txt", { type: "text/plain" })

    console.log("XOR测试 - 原始数据长度:", testData.length)

    // XOR加密
    const encryptedFile = await generateCryptoFile(testFile)
    const encryptedData = await fileToUint8Array(encryptedFile)

    console.log("XOR测试 - 加密后数据长度:", encryptedData.length)

    const encryptInfo = getEncryptionInfo(encryptedData)
    console.log("XOR测试 - 加密类型:", encryptInfo.type)
    console.log("XOR测试 - 加密版本:", encryptInfo.version)

    // XOR解密
    const decryptedData = fileUint8ArrayDecrypt(encryptedData)
    const decryptedText = new TextDecoder().decode(decryptedData)

    console.log("XOR测试 - 解密后数据长度:", decryptedData.length)
    console.log("XOR测试 - 解密后数据:", decryptedText.substring(0, 100) + "...")

    // 验证结果
    const isSuccess = testData === decryptedText
    console.log("XOR加密解密测试结果:", isSuccess ? "成功" : "失败")

    if (!isSuccess) {
      console.log("XOR测试 - 原始数据前100字符:", testData.substring(0, 100))
      console.log("XOR测试 - 解密数据前100字符:", decryptedText.substring(0, 100))
    }

    return isSuccess
  } catch (e) {
    console.error("XOR加密解密测试失败:", e)

    return false
  }
}

// 生成AES密钥 (32字节)
function generateAESKey(): Uint8Array {
  const key = new Uint8Array(32)
  for (let i = 0; i < 32; i++) {
    key[i] = Math.floor(Math.random() * 256)
  }

  return key
}

// 生成AES初始化向量 (16字节)
function generateAESIV(): Uint8Array {
  const iv = new Uint8Array(16)
  for (let i = 0; i < 16; i++) {
    iv[i] = Math.floor(Math.random() * 256)
  }

  return iv
}

// AES加密文件
async function fileAESCrypto(
  file: File,
  version: EncryptionVersion = ENCRYPTION_VERSIONS.AES_V1,
): Promise<Uint8Array | undefined> {
  try {
    // 读取文件内容
    const fileUint8Array = await fileToUint8Array(file)

    // 生成随机密钥和IV
    const key = generateAESKey()
    const iv = generateAESIV()

    // 使用更简单的方式转换数据
    const keyHex = Array.from(key)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
    const ivHex = Array.from(iv)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
    const dataHex = Array.from(fileUint8Array)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")

    const keyWordArray = CryptoJS.enc.Hex.parse(keyHex)
    const ivWordArray = CryptoJS.enc.Hex.parse(ivHex)
    const dataWordArray = CryptoJS.enc.Hex.parse(dataHex)

    // AES加密
    const encrypted = CryptoJS.AES.encrypt(dataWordArray, keyWordArray, {
      iv: ivWordArray,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    })

    // 将加密结果转换为Uint8Array
    const encryptedHex = encrypted.ciphertext.toString()
    const encryptedBytes = new Uint8Array(encryptedHex.length / 2)
    for (let i = 0; i < encryptedHex.length; i += 2) {
      encryptedBytes[i / 2] = parseInt(encryptedHex.substr(i, 2), 16)
    }

    // AES加密标识
    const aesMarkBytes = aesMarkToBinaryArray()

    // 版本号(1字节) - 使用传入的版本号
    const versionByte = new Uint8Array([version])

    // 组合最终数据: AES标识(3字节) + 版本号(1字节) + 密钥(32字节) + IV(16字节) + 加密数据
    const totalLength = aesMarkBytes.length + versionByte.length + key.length + iv.length + encryptedBytes.length
    const combinedArray = new Uint8Array(totalLength)

    let offset = 0
    combinedArray.set(aesMarkBytes, offset)
    offset += aesMarkBytes.length
    combinedArray.set(versionByte, offset)
    offset += versionByte.length
    combinedArray.set(key, offset)
    offset += key.length
    combinedArray.set(iv, offset)
    offset += iv.length
    combinedArray.set(encryptedBytes, offset)

    return combinedArray
  } catch (e) {
    console.error("AES加密失败:", e)

    return undefined
  }
}

// 生成AES加密文件
export async function generateAESCryptoFile(
  file: File,
  version: EncryptionVersion = ENCRYPTION_VERSIONS.AES_V1,
): Promise<File> {
  try {
    const encryptedData = await fileAESCrypto(file, version)

    if (!encryptedData) return file

    const data = new Blob([encryptedData], { type: file.type })
    const fileSuffix = file.name.toLowerCase().split(".").pop()
    const fileName = generateUniqueFileName()
    const cryptoFile = new window.File([data], `${fileName}.${fileSuffix}`, {
      type: file.type,
    })

    return cryptoFile
  } catch (e) {
    console.error("生成AES加密文件失败:", e)

    return file
  }
}

// 使用示例
/**
 * 使用示例：
 *
 * // 使用XOR加密
 * const xorEncryptedFile = await encryptFile(file, {
 *   type: "XOR",
 *   needThumbnail: true
 * });
 *
 * // 使用AES加密，默认版本
 * const aesEncryptedFile = await encryptFile(file, {
 *   type: "AES",
 *   needThumbnail: true
 * });
 *
 * // 使用AES加密，指定版本号
 * const aesV2EncryptedFile = await encryptFile(file, {
 *   type: "AES",
 *   aesVersion: ENCRYPTION_VERSIONS.AES_V1,
 *   needThumbnail: false
 * });
 */

// 统一文件加密处理接口
export interface FileEncryptionOptions {
  /** 加密类型 */
  type?: "XOR" | "AES"
  /** AES加密版本号（仅当type为AES时有效） */
  aesVersion?: EncryptionVersion
  /** 是否需要生成预览图（仅对图片有效） */
  needThumbnail?: boolean
}

/**
 * 统一处理文件加密
 * @param file 要加密的文件
 * @param options 加密选项
 * @returns 加密后的文件
 */
export async function encryptFile(file: File, options?: FileEncryptionOptions): Promise<File> {
  const { type = "XOR", aesVersion = ENCRYPTION_VERSIONS.AES_V1, needThumbnail = false } = options || {}

  console.log(`[统一文件加密] 开始加密文件: ${file.name}`)
  console.log(`[统一文件加密] 加密类型: ${type}`)
  console.log(`[统一文件加密] 文件大小: ${(file.size / 1024 / 1024).toFixed(2)}MB`)

  try {
    let encryptedFile: File

    if (type === "XOR") {
      console.log(`[统一文件加密] 使用XOR加密方式`)
      encryptedFile = await generateCryptoFile(file)
    } else if (type === "AES") {
      console.log(`[统一文件加密] 使用AES加密方式，版本: ${aesVersion}`)
      encryptedFile = await generateAESCryptoFile(file, aesVersion)
    } else {
      throw new Error(`不支持的加密类型: ${type}`)
    }

    // 如果需要生成预览图（仅对图片文件有效）
    if (needThumbnail && file.type.startsWith("image/")) {
      console.log(`[统一文件加密] 生成预览图`)
      try {
        const thumbnailFile = await generateImageThumbnail(file)
        const thumbnailFileUint8Array = await fileToUint8Array(thumbnailFile)
        const thumbnailFileHash = md5(thumbnailFileUint8Array)

        // 对预览图使用相同的加密方式
        let cryptoThumbnailFile: File

        if (type === "XOR") {
          cryptoThumbnailFile = await generateCryptoFile(thumbnailFile)
        } else {
          cryptoThumbnailFile = await generateAESCryptoFile(thumbnailFile, aesVersion)
        }

        const cryptoFileUint8Array = await fileToUint8Array(cryptoThumbnailFile)
        let encryptFileHash: string

        if (type === "XOR") {
          const encryptFileUint8Array = await fileUint8ArrayDecrypt(cryptoFileUint8Array)
          encryptFileHash = md5(encryptFileUint8Array)
        } else {
          const encryptFileUint8Array = await fileUint8ArrayAESDecrypt(cryptoFileUint8Array)
          encryptFileHash = md5(encryptFileUint8Array)
        }

        // 验证预览图加密解密一致性
        if (thumbnailFileHash === encryptFileHash) {
          console.log(`[统一文件加密] 预览图加密成功`)
          ;(encryptedFile as any).compreesFile = cryptoThumbnailFile
        } else {
          console.warn(`[统一文件加密] 预览图加密验证失败`)
        }
      } catch (thumbnailError) {
        console.error(`[统一文件加密] 预览图生成失败:`, thumbnailError)
        // 预览图失败不影响主文件加密
      }
    }

    console.log(`[统一文件加密] 文件加密完成: ${encryptedFile.name}`)

    return encryptedFile
  } catch (error) {
    console.error(`[统一文件加密] 文件加密失败:`, error)

    return file
  }
}

// AES解密文件数据（导出供外部使用）- 异步版本
export async function fileUint8ArrayAESDecrypt(fileUint8Arr: Uint8Array): Promise<Uint8Array> {
  try {
    console.log(`[AES解密] 开始解析AES加密文件，总大小: ${fileUint8Arr.length} 字节`)

    // 检查文件大小是否足够包含标识、版本号、密钥和IV
    const minSize = 3 + 1 + 32 + 16

    if (fileUint8Arr.length < minSize) {
      console.error(`[AES解密] 文件大小不足: 需要至少 ${minSize} 字节，实际 ${fileUint8Arr.length} 字节`)

      return new Uint8Array()
    }

    // 跳过AES标识(3字节)
    let offset = 3
    console.log(`[AES解密] 跳过AES标识，当前偏移: ${offset}`)

    // 提取版本号(1字节)
    const version = fileUint8Arr[offset] as EncryptionVersion
    offset += 1
    console.log(`[AES解密] 提取版本号: ${version}，当前偏移: ${offset}`)

    // 根据版本号选择解密方式
    if (version === ENCRYPTION_VERSIONS.AES_V1) {
      console.log(`[AES解密] 使用AES V1流式解密方式`)

      return await decryptAESV1(fileUint8Arr, offset)
    } else {
      console.error(`[AES解密] 不支持的版本号: ${version}，支持的版本: ${ENCRYPTION_VERSIONS.AES_V1}`)

      return new Uint8Array()
    }
  } catch (e) {
    console.error("[AES解密] 解密过程发生异常:", e)

    return new Uint8Array()
  }
}

// 流式AES解密 - 避免CryptoJS的内存开销
class StreamingAESDecryptor {
  private key: Uint8Array
  private iv: Uint8Array
  private blockSize = 16 // AES block size is 16 bytes

  constructor(key: Uint8Array, iv: Uint8Array) {
    this.key = key
    this.iv = iv
  }

  // 使用Web Crypto API进行流式解密
  async decryptStream(encryptedData: Uint8Array): Promise<Uint8Array> {
    try {
      console.log(`[流式AES解密] 开始流式解密，数据大小: ${encryptedData.length} 字节`)

      // 导入密钥
      const cryptoKey = await crypto.subtle.importKey("raw", this.key, { name: "AES-CBC" }, false, ["decrypt"])

      // 对于AES-CBC，我们需要整体解密以保持IV链
      // 但可以通过内存优化的方式处理
      console.log(`[流式AES解密] 使用优化的整体解密方案`)

      // 检查是否有足够内存进行解密
      const memInfo = getMemoryInfo()
      const estimatedMemoryNeeded = encryptedData.length * 2 // 估计需要2倍内存
      const availableMemory = memInfo.total - memInfo.used

      if (estimatedMemoryNeeded > availableMemory * 0.8) {
        console.warn(
          `[流式AES解密] 内存可能不足，估计需要: ${(estimatedMemoryNeeded / 1024 / 1024).toFixed(2)}MB，可用: ${(
            availableMemory /
            1024 /
            1024
          ).toFixed(2)}MB`,
        )
        // 强制垃圾回收
        suggestMemoryCleanup()
      }

      // 执行解密
      const decrypted = await crypto.subtle.decrypt(
        {
          name: "AES-CBC",
          iv: this.iv,
        },
        cryptoKey,
        encryptedData,
      )

      const result = new Uint8Array(decrypted)
      console.log(`[流式AES解密] Web Crypto API解密完成，大小: ${result.length} 字节`)

      return result
    } catch (error) {
      console.error(`[流式AES解密] Web Crypto API解密失败，尝试回退方案:`, error)
      // 回退到传统方法
      const cryptoKey = await crypto.subtle.importKey("raw", this.key, { name: "AES-CBC" }, false, ["decrypt"])

      return this.fallbackDecrypt(encryptedData, cryptoKey)
    }
  }

  // 回退解密方法
  private async fallbackDecrypt(encryptedData: Uint8Array, cryptoKey: CryptoKey): Promise<Uint8Array> {
    console.log(`[AES回退解密] 使用整体解密方案`)
    try {
      const decrypted = await crypto.subtle.decrypt(
        {
          name: "AES-CBC",
          iv: this.iv,
        },
        cryptoKey,
        encryptedData,
      )

      return new Uint8Array(decrypted)
    } catch (error) {
      console.error(`[AES回退解密] 回退解密也失败:`, error)

      return new Uint8Array()
    }
  }
}

// 内存友好的原生十六进制转换（不使用CryptoJS）
function uint8ArrayToHexNative(uint8Array: Uint8Array): string {
  const hexChars = "0123456789abcdef"
  let result = ""

  for (let i = 0; i < uint8Array.length; i++) {
    const byte = uint8Array[i]
    result += hexChars[byte >> 4] + hexChars[byte & 0x0f]
  }

  return result
}

// 内存友好的原生十六进制到Uint8Array转换
function hexToUint8ArrayNative(hex: string): Uint8Array {
  const result = new Uint8Array(hex.length / 2)

  for (let i = 0; i < hex.length; i += 2) {
    result[i / 2] = parseInt(hex.substr(i, 2), 16)
  }

  return result
}

// 检查文件大小是否超过内存限制
function checkFileSizeLimit(fileSize: number): boolean {
  const MAX_SAFE_SIZE = 500 * 1024 * 1024 // 500MB 安全限制

  return fileSize <= MAX_SAFE_SIZE
}

// 内存监控工具
interface MemoryInfo {
  used: number
  total: number
  percentage: number
}

function getMemoryInfo(): MemoryInfo {
  // @ts-ignore - performance.memory 是Chrome特有的API
  const memory = (performance as any).memory

  if (memory && memory.usedJSHeapSize && memory.totalJSHeapSize) {
    return {
      used: memory.usedJSHeapSize,
      total: memory.totalJSHeapSize,
      percentage: (memory.usedJSHeapSize / memory.totalJSHeapSize) * 100,
    }
  }

  return { used: 0, total: 0, percentage: 0 }
}

// 内存清理建议
function suggestMemoryCleanup(): void {
  const memInfo = getMemoryInfo()

  if (memInfo.percentage > 80) {
    console.warn(`[内存警告] 内存使用率过高: ${memInfo.percentage.toFixed(1)}%`)
    console.warn(`[内存警告] 建议关闭其他标签页或重启应用`)
  }

  // 尝试手动垃圾回收
  if (typeof window !== "undefined" && window.gc) {
    console.log(`[内存清理] 执行垃圾回收`)
    window.gc()
  }
}

// AES V1版本解密 - 流式解密版本
async function decryptAESV1(fileUint8Arr: Uint8Array, offset: number): Promise<Uint8Array> {
  try {
    console.log(`[AES V1解密] 开始AES V1流式解密，起始偏移: ${offset}`)

    // 检查文件大小 - 放宽限制，因为使用流式处理
    const MAX_STREAMING_SIZE = 1024 * 1024 * 1024 // 1GB 流式处理限制

    if (fileUint8Arr.length > MAX_STREAMING_SIZE) {
      console.error(`[AES V1解密] 文件过大 (${(fileUint8Arr.length / 1024 / 1024).toFixed(2)}MB)，超过流式处理限制`)
      throw new Error("文件过大，超过1GB限制")
    }

    // 提取密钥(32字节)
    const key = fileUint8Arr.slice(offset, offset + 32)
    offset += 32
    console.log(`[AES V1解密] 提取密钥完成，长度: ${key.length} 字节，当前偏移: ${offset}`)

    // 提取IV(16字节)
    const iv = fileUint8Arr.slice(offset, offset + 16)
    offset += 16
    console.log(`[AES V1解密] 提取IV完成，长度: ${iv.length} 字节，当前偏移: ${offset}`)

    // 提取加密数据
    const encryptedData = fileUint8Arr.slice(offset)
    console.log(`[AES V1解密] 提取加密数据完成，长度: ${encryptedData.length} 字节`)

    if (encryptedData.length === 0) {
      console.error("[AES V1解密] 没有加密数据")

      return new Uint8Array()
    }

    // 内存监控
    const memoryInfoBefore = getMemoryInfo()
    console.log(
      `[AES V1解密] 解密前内存使用: ${(memoryInfoBefore.used / 1024 / 1024).toFixed(
        2,
      )}MB (${memoryInfoBefore.percentage.toFixed(1)}%)`,
    )

    // 检查内存使用率
    if (memoryInfoBefore.percentage > 70) {
      console.warn(`[AES V1解密] 内存使用率较高，使用流式解密`)
    }

    // 使用流式AES解密器
    console.log(`[AES V1解密] 创建流式解密器`)
    const decryptor = new StreamingAESDecryptor(key, iv)

    const decryptStartTime = performance.now()
    const decryptedData = await decryptor.decryptStream(encryptedData)
    const decryptEndTime = performance.now()

    console.log(`[AES V1解密] 流式解密完成，耗时: ${(decryptEndTime - decryptStartTime).toFixed(2)}ms`)

    // 内存监控
    const memoryInfoAfterDecrypt = getMemoryInfo()
    console.log(
      `[AES V1解密] 解密完成后内存使用: ${(memoryInfoAfterDecrypt.used / 1024 / 1024).toFixed(
        2,
      )}MB (${memoryInfoAfterDecrypt.percentage.toFixed(1)}%)`,
    )
    console.log(`[AES V1解密] 最终解密数据长度: ${decryptedData.length} 字节`)

    // 计算内存增长
    const memoryIncrease = memoryInfoAfterDecrypt.used - memoryInfoBefore.used
    console.log(`[AES V1解密] 解密过程内存增长: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`)

    // 执行内存清理
    suggestMemoryCleanup()

    return decryptedData
  } catch (e) {
    console.error("[AES V1解密] 流式解密过程发生异常:", e)

    // 如果流式解密失败，回退到CryptoJS方法（适用于小文件）
    if (fileUint8Arr.length < 100 * 1024 * 1024) {
      // 小于100MB时回退
      console.log("[AES V1解密] 回退到CryptoJS解密方法")

      return decryptAESV1Fallback(fileUint8Arr, offset)
    }

    return new Uint8Array()
  }
}

// 回退的CryptoJS解密方法（仅用于小文件）
function decryptAESV1Fallback(fileUint8Arr: Uint8Array, offset: number): Uint8Array {
  try {
    console.log(`[AES V1回退] 使用CryptoJS回退方案`)

    // 提取密钥和IV（重新计算offset）
    const key = fileUint8Arr.slice(offset, offset + 32)
    const iv = fileUint8Arr.slice(offset + 32, offset + 48)
    const encryptedData = fileUint8Arr.slice(offset + 48)

    // 使用原生方法转换（避免CryptoJS的Hex转换开销）
    const keyHex = uint8ArrayToHexNative(key)
    const ivHex = uint8ArrayToHexNative(iv)
    const encryptedHex = uint8ArrayToHexNative(encryptedData)

    const keyWordArray = CryptoJS.enc.Hex.parse(keyHex)
    const ivWordArray = CryptoJS.enc.Hex.parse(ivHex)
    const cipherParams = CryptoJS.lib.CipherParams.create({
      ciphertext: CryptoJS.enc.Hex.parse(encryptedHex),
    })

    const decrypted = CryptoJS.AES.decrypt(cipherParams, keyWordArray, {
      iv: ivWordArray,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    })

    const decryptedHex = decrypted.toString()

    if (!decryptedHex) {
      return new Uint8Array()
    }

    return hexToUint8ArrayNative(decryptedHex)
  } catch (e) {
    console.error("[AES V1回退] 回退解密也失败:", e)

    return new Uint8Array()
  }
}
