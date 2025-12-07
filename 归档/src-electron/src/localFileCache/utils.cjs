const path = require("node:path")
const fs = require("node:fs")
const { app } = require("electron")
const CryptoJS = require("crypto-js")
const urlModule = require("node:url")

const FileCacheType = {
  // 头像缓存
  AVATAR: 0,
  // 图片缓存
  IMAGE: 1,
  // 表情包表情
  STICKER: 2,
  // 视频缓存
  MEDIA: 3,
  // 文件缓存
  FILE: 4,
}
const matchDateFormUrlRegex = /^\d{6,8}$/
const CACHE_TEMP_FOLDER = "temp"
const FILE_CACHE_FOLDER = app.getPath("userData")
const FILE_CACHE_FOLDER_BASE = "assetsIm/assetsIm_File"
const FILE_CACHE_FOLDER_PREFIX = path.resolve(FILE_CACHE_FOLDER, FILE_CACHE_FOLDER_BASE)

/**
 * Retrieves a date string from a given URL.
 *
 * @param {string} url - The URL from which to retrieve the date string.
 *
 * @returns {string} The extracted date string in the format "YYYYMM" or "000000" if not found.
 */
const getDateFromUrl = (url) => {
  const defaultFileCacheDate = "0000-00"
  if (!url || url.length === 0 || typeof url !== "string") {
    return defaultFileCacheDate
  }
  const dateString = url.split("/").find((str) => {
    return matchDateFormUrlRegex.test(str)
  })
  if (!dateString) {
    return defaultFileCacheDate
  }

  return dateString.slice(0, 4) + "-" + dateString.slice(4, 6)
}

/**
 * Creates a file or a folder (if it doesn't exist) at the specified path.
 * 创建和检查folder是否存在，不存在就创建，存在就返回folder
 * 返回的folder是绝对地址
 *
 * @param {string} fileFolder - The path of the file or folder to be created.
 */
const safeCreateFileFolder = (fileFolder) => {
  // 检查一下如果已经有了文件夹，就不用去创建了
  try {
    if (!fs.existsSync(fileFolder)) {
      fs.mkdirSync(fileFolder, { recursive: true })
      fs.mkdirSync(path.join(fileFolder, CACHE_TEMP_FOLDER), { recursive: true })
    }
  } catch (error) {
    console.error("fs.existsSync error", error)
  }
}

function makeFolderByCacheType({ userId, groupId, cacheType, date }) {
  switch (cacheType) {
    case FileCacheType.IMAGE:
      return `${userId}/chat/image/${date}/`
    case FileCacheType.AVATAR:
      return groupId ? `${userId}/avatar/${groupId}` : `${userId}/avatar/`
    case FileCacheType.STICKER:
      return `${userId}/chat/sticker/${date}/`
    case FileCacheType.MEDIA:
      return `${userId}/chat/media/${date}/`
    case FileCacheType.FILE:
      return `${userId}/chat/file/${date}/`
    default:
      // 未知类型，暂时用
      return `${userId}/chat/${date}/`
  }
}

/**
 *
 * @param {string} extname
 * @return {string} extname
 */
const fixedFileExtname = (extname) => {
  if (!extname || extname === ".") {
    return ""
  }

  let tempExtname
  // fix .svg+xml
  tempExtname = extname.replace(/\+xml/g, "")
  // anymore ?

  return tempExtname
}

const makeCacheFilepath = ({ userId, url, groupId, cacheType }) => {
  if (!url) {
    return ""
  }
  const tempUrl = urlModule.parse(decodeURIComponent(url).split("?")[0])
  let extname = fixedFileExtname(path.extname(tempUrl.pathname))
  const filename = CryptoJS.MD5(url).toString(CryptoJS.enc.Hex)
  const date = getDateFromUrl(url)
  const folder = path.resolve(
    FILE_CACHE_FOLDER_PREFIX,
    makeFolderByCacheType({
      userId,
      groupId,
      cacheType,
      date,
    }),
  )
  safeCreateFileFolder(folder)

  return [
    path.resolve(folder, `${filename}${extname}`),
    path.resolve(folder, CACHE_TEMP_FOLDER, `${filename}${extname}`),
  ]
}

const moveTempFileToRealPath = (tempFilepath, filepath, callback = (error) => {}) => {
  fs.rename(tempFilepath, filepath, (err) => {
    callback(err)
    if (err) {
      console.error("An error occurred while file move failed:", err)
      return
    }
  })
}

const safeCleanupFolder = (folder = FILE_CACHE_FOLDER_PREFIX) => {
  try {
    if (!fs.existsSync(folder)) {
      return
    }
    // 这一行看着没啥用，但是不能删！！
    if (!folder.includes(FILE_CACHE_FOLDER_BASE) && !folder.includes(FILE_CACHE_FOLDER)) {
      return
    }
    fs.rmSync(folder, { recursive: true })
  } catch (error) {
    console.error("fs.existsSync or rmdirSync failed, error: ", error)
  }
}
//-----------------------------------------------------------------------
// 为什么要维持一个队列？这里是缓存优化性能手段，在执行时粗步估算应该能提高好10倍以上的性能开销。
//-----------------------------------------------------------------------
const pendingFileQueue = new Map()
const fileQueueHas = (filepath) => {
  return pendingFileQueue.has(filepath)
}
const enFileQueue = (filepath) => {
  if (fileQueueHas(filepath)) {
    return
  }
  pendingFileQueue.set(filepath, true)
}
const deFileQueue = (filepath) => {
  if (!fileQueueHas(filepath)) {
    return
  }
  pendingFileQueue.delete(filepath)
}

module.exports = {
  makeCacheFilepath,
  moveTempFileToRealPath,
  deFileQueue,
  enFileQueue,
  fileQueueHas,
  safeCleanupFolder,
}
