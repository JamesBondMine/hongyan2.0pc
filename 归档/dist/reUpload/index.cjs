const fs = require("node:fs")
const { ipcMain } = require("electron")
const { safeClearUploadFileCache, saveFileToLocal, generateFileCryptoPath, getMimeType } = require("./utils.cjs")
const { uploadMedia } = require("./upload.cjs")

// 清空上传缓存
const clearUploadFileCache = () => {
  safeClearUploadFileCache()
}

// 保存缓存文件
const saveUploadFile = (event, saveUploadFileParams) => {
  return saveFileToLocal(saveUploadFileParams)
}

// 读取缓存文件并上传
const reUploadFile = async (event, reUploadFileParams) => {
  const { localPath, thumbnailPath, userId, ...uploadMediaParams } = reUploadFileParams

  if (!localPath || !fs.existsSync(localPath)) return

  try {
    // 获取 MIME 类型
    const fileType = getMimeType(localPath)

    if (fileType.startsWith("image/") || fileType.startsWith("video/")) {
      // 生成加密文件
      const localCryptoPath = await generateFileCryptoPath({ localPath, userId })
      const thumbnailCryptoPath = await generateFileCryptoPath({ localPath: thumbnailPath, userId })
      // 上传原文件
      const original = await uploadMedia({ ...uploadMediaParams, localPath: localCryptoPath })
      // 上传预览图
      const thumbnail = await uploadMedia({ ...uploadMediaParams, localPath: thumbnailCryptoPath })

      return { original, thumbnail }
    } else {
      // 上传文件
      const original = await uploadMedia({ ...uploadMediaParams, localPath })

      return { original, thumbnail: "" }
    }
  } catch (e) {
    console.log(e)
    return
  }
}

const registerReUpload = () => {
  ipcMain.on("clearUploadFileCache", clearUploadFileCache)
  ipcMain.handle("saveUploadFile", saveUploadFile)
  ipcMain.handle("reUploadFile", reUploadFile)
}

module.exports = { registerReUpload }
