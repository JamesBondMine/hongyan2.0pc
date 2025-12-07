const fs = require("node:fs")
const path = require("node:path")
const { app } = require("electron")
const CryptoJS = require("crypto-js")
const { v4: uuidV4 } = require("uuid")

const USER_CACHE_TEMP_FOLDER = "temp"
const USER_CACHE_FILE_FOLDER = app.getPath("userData")
const UPLOAD_CACHE_FILE_FOLDER = "assetsIm/upload"
const UPLOAD_CACHE_FILE_FOLDER_PREFIX = path.resolve(USER_CACHE_FILE_FOLDER, UPLOAD_CACHE_FILE_FOLDER)

// 自定义 MIME 类型映射
const mimeTypes = {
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

// 获取文件的 MIME 类型
function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase() // 获取文件扩展名并转换为小写

  return mimeTypes[ext] || "" // 如果未找到匹配，返回默认 MIME 类型
}

// 安全创建文件夹
function safeCreateFileFolder(fileFolder) {
  try {
    if (!fs.existsSync(fileFolder)) {
      fs.mkdirSync(fileFolder, { recursive: true })
      fs.mkdirSync(path.join(fileFolder, USER_CACHE_TEMP_FOLDER), { recursive: true })
    }
  } catch (e) {
    console.log(e)
  }
}

// 安全清空上传文件缓存
function safeClearUploadFileCache(folder = UPLOAD_CACHE_FILE_FOLDER_PREFIX) {
  try {
    if (!fs.existsSync(folder)) return

    if (!folder.includes(UPLOAD_CACHE_FILE_FOLDER) && !folder.includes(USER_CACHE_FILE_FOLDER)) return

    fs.rmSync(folder, { recursive: true })
  } catch (e) {
    console.log(e)
  }
}

// 生成对应的文件路径
function generateUploadCacheFileUrl(userId) {
  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth() + 1
  const day = today.getDate()

  return `${userId}/${year}-${month}/${day}/`
}

// 生成随机文件名，保证唯一性
function generateUniqueFileName(fileSuffix) {
  return CryptoJS.MD5(uuidV4()) + "." + fileSuffix
}

// 生成对应的文件缓存地址
function generateUploadCacheFile({ fileName, fileSuffix, userId }) {
  if (!fileName) return

  if (!fileSuffix) {
    fileSuffix = fileName.split(".").pop().toLowerCase()
  }

  const newFileName = generateUniqueFileName(fileSuffix)
  const folder = path.resolve(UPLOAD_CACHE_FILE_FOLDER_PREFIX, generateUploadCacheFileUrl(userId))
  // 创建文件夹
  safeCreateFileFolder(folder)

  return {
    filePath: path.resolve(folder, newFileName),
    fileTempPath: path.resolve(folder, USER_CACHE_TEMP_FOLDER, newFileName),
  }
}

// 存储文件到本地
function saveFileToLocal({ fileName, fileBuffer, userId }) {
  const cacheFileRes = generateUploadCacheFile({ fileName, userId })

  if (!cacheFileRes) return

  const { filePath, fileTempPath } = cacheFileRes

  try {
    fs.writeFileSync(filePath, Buffer.from(fileBuffer))

    return filePath
  } catch (e) {
    console.log(e)
    return
  }
}

// 加密方法
function encryptXOR(bytes, key) {
  if (!bytes || bytes.length === 0 || !key || key.length === 0) {
    return bytes
  }

  const len = bytes.length
  const result = Buffer.alloc(len)

  for (let i = 0; i < len; i++) {
    result[i] = bytes[i] ^ key[i % key.length]
  }

  return result
}

// 加密标记转为 uint8Array
function markToBinaryArray() {
  const str = "XOR"
  const array = []

  for (let i = 0; i < str.length; i++) {
    const value = str.charCodeAt(i)
    // 如果字符编码值超过 0xff，则将其替换为 0x20，否则使用原编码值
    array.push(value > 0xff ? 0x20 : value)
  }

  return Buffer.from(array)
}

// 随机读取文件中的某些字节
async function randomAccessFile(filePath, start, end) {
  const length = end - start
  const buffer = Buffer.alloc(length)
  let fileDescriptor

  try {
    fileDescriptor = fs.openSync(filePath, "r")
    fs.readSync(fileDescriptor, buffer, 0, length, start)

    return buffer
  } catch (e) {
    return
  } finally {
    fs.closeSync(fileDescriptor)
  }
}

// 文件加密
async function fileToCryptoBinary(filePath) {
  try {
    // 获取文件大小
    const stats = await fs.statSync(filePath)
    const fileSize = stats.size
    // 取文件最后 256 个字节作为加密的 key
    const fileLast256Bytes = await randomAccessFile(filePath, fileSize - 256, fileSize)
    // 取文件前 128 个字节作为要加密的数据
    const fileFirst128Bytes = await randomAccessFile(filePath, 0, 128)
    // 使用 XOR 加密数据
    const encryptBytes = encryptXOR(fileFirst128Bytes, fileLast256Bytes)
    // 读取文件 128 字节后的部分
    const newFileNo128Bytes = await randomAccessFile(filePath, 128, fileSize)
    // 获取加密标识的二进制数据
    const markBytes = markToBinaryArray()

    if (encryptBytes && markBytes && newFileNo128Bytes) {
      const mergedBuffer = Buffer.concat([markBytes, encryptBytes, newFileNo128Bytes])

      return mergedBuffer
    } else {
      return
    }
  } catch (e) {
    // console.log("图片处理失败", { filePath, stage: "图片转二进制失败" })
    return
  }
}

// 文件加密函数
async function generateFileCryptoPath({ localPath, userId }) {
  if (!localPath) return

  // 获取文件名（不包含路径）
  const fileName = path.basename(localPath)

  try {
    const fileBufferArray = await fileToCryptoBinary(localPath)

    if (!fileBufferArray) return

    // 将加密数据存入本地
    return saveFileToLocal({ fileName, fileBuffer: fileBufferArray, userId })
  } catch (e) {
    // console.log(e)
    return
  }
}

module.exports = {
  getMimeType,
  generateFileCryptoPath,
  safeClearUploadFileCache,
  saveFileToLocal,
}
