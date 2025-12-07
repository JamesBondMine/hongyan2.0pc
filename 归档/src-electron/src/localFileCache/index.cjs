const fs = require("node:fs")
const { ipcMain } = require("electron")
const { pipeline } = require("node:stream/promises")
const {
  makeCacheFilepath,
  moveTempFileToRealPath,
  deFileQueue,
  fileQueueHas,
  enFileQueue,
  safeCleanupFolder,
} = require("./utils.cjs")
const axios = require("axios")

const saveFileFromNetwork = async (event, { userId, url, groupId, cacheType }) => {
  // console.log("[saveFileFromNetwork] 开始从网络下载文件", {
  //   userId,
  //   url: url ? url.substring(0, 100) + (url.length > 100 ? '...' : '') : null,
  //   groupId,
  //   cacheType
  // })

  if (!url) {
    console.warn("[saveFileFromNetwork] URL为空，取消下载")
    return
  }

  const [filepath, tempFilepath] = makeCacheFilepath({ userId, url, groupId, cacheType })
  // console.log("[saveFileFromNetwork] 生成文件路径", {
  //   filepath: filepath ? filepath.substring(filepath.lastIndexOf('/') + 1) : null,
  //   tempFilepath: tempFilepath ? tempFilepath.substring(tempFilepath.lastIndexOf('/') + 1) : null
  // })

  if (fileQueueHas(filepath)) {
    // console.log("[saveFileFromNetwork] 文件已在队列中，取消下载", { filepath: filepath.substring(filepath.lastIndexOf('/') + 1) })
    return
  }

  try {
    enFileQueue(filepath)
    // console.log("[saveFileFromNetwork] 文件已加入队列，开始网络请求")

    const response = await axios({
      method: "GET",
      url: url,
      responseType: "stream",
      httpsAgent: new (require("https").Agent)({ rejectUnauthorized: false }), // 等同于 strictSSL: false
    })

    // console.log("[saveFileFromNetwork] 网络请求成功，开始写入文件", {
    //   statusCode: response.status,
    //   contentLength: response.headers['content-length'],
    //   tempFilepath: tempFilepath.substring(tempFilepath.lastIndexOf('/') + 1)
    // })

    // 创建写入流
    const writer = fs.createWriteStream(tempFilepath)

    // 从响应中获取数据并保存到文件，处理完毕后关闭流
    await pipeline(response.data, writer)

    // console.log("[saveFileFromNetwork] 文件流写入完成")

    // 手动释放内存
    response.data = null

    moveTempFileToRealPath(tempFilepath, filepath, () => {
      // console.log("[saveFileFromNetwork] 文件移动完成，从队列中移除", {
      //   finalPath: filepath.substring(filepath.lastIndexOf('/') + 1)
      // })
      deFileQueue(filepath)
    })
  } catch (err) {
    console.error("[saveFileFromNetwork] 网络下载文件失败: ", err.message)
    console.error("[saveFileFromNetwork] 失败的文件路径: ", filepath)
    console.error("[saveFileFromNetwork] 失败的URL: ", url)
    deFileQueue(filepath)
  }
}

const saveFile = (event, { userId, url, groupId, cacheType, data }) => {
  // console.log("[saveFile] 开始保存文件", {
  //   userId,
  //   url: url ? url.substring(0, 100) + (url.length > 100 ? '...' : '') : null,
  //   groupId,
  //   cacheType,
  //   hasData: !!data,
  //   dataSize: data ? data.length : 0
  // })

  const [filepath, tempFilepath] = makeCacheFilepath({
    userId,
    url,
    groupId,
    cacheType,
  })

  // console.log("[saveFile] 生成文件路径", {
  //   filepath: filepath ? filepath.substring(filepath.lastIndexOf('/') + 1) : null,
  //   tempFilepath: tempFilepath ? tempFilepath.substring(tempFilepath.lastIndexOf('/') + 1) : null
  // })

  if (fileQueueHas(filepath)) {
    // console.log("[saveFile] 文件已在队列中，直接返回", { filepath: filepath.substring(filepath.lastIndexOf('/') + 1) })
    return filepath
  }

  try {
    if (data) {
      // console.log("[saveFile] 开始保存解密后的数据到文件", {
      //   dataSize: data.length,
      //   tempFilepath: tempFilepath.substring(tempFilepath.lastIndexOf('/') + 1)
      // })

      enFileQueue(filepath)
      // console.log("[saveFile] 文件已加入队列")

      fs.writeFile(tempFilepath, Buffer.from(data), (error) => {
        // 手动释放内存
        data = null
        if (error) {
          console.error("[saveFile] 写入文件失败: ", error)
          console.error("[saveFile] 失败的文件路径: ", tempFilepath)
          deFileQueue(filepath)
          return
        }

        // console.log("[saveFile] 临时文件写入成功，开始移动到最终位置", {
        //   from: tempFilepath.substring(tempFilepath.lastIndexOf('/') + 1),
        //   to: filepath.substring(filepath.lastIndexOf('/') + 1)
        // })

        // succeed , move file
        moveTempFileToRealPath(tempFilepath, filepath, () => {
          // console.log("[saveFile] 文件移动完成，从队列中移除", {
          //   finalPath: filepath.substring(filepath.lastIndexOf('/') + 1)
          // })
          deFileQueue(filepath)
        })
      })
    } else {
      // console.log("[saveFile] 没有数据，调用网络下载", {
      //   userId,
      //   url: url ? url.substring(0, 100) + (url.length > 100 ? '...' : '') : null,
      //   groupId,
      //   cacheType
      // })

      // deFileQueue(filepath)

      // 这里故意写成异步调用的，不要去等待or catch错误
      saveFileFromNetwork(event, {
        userId,
        url,
        groupId,
        cacheType,
      })
    }

    // console.log("[saveFile] 返回文件路径", { filepath: filepath.substring(filepath.lastIndexOf('/') + 1) })
    return filepath
  } catch (err) {
    console.error("[saveFile] 保存文件异常: ", err)
    console.error("[saveFile] 异常文件路径: ", filepath)
    console.error("[saveFile] 异常URL: ", url)
    deFileQueue(filepath)

    return ""
  }
}

const readFile = (event, { userId, url, groupId, cacheType }) => {
  // console.log("[readFile] 开始读取文件", {
  //   userId,
  //   url: url ? url.substring(0, 100) + (url.length > 100 ? '...' : '') : null,
  //   groupId,
  //   cacheType
  // })

  try {
    const [filepath] = makeCacheFilepath({
      userId,
      url,
      groupId,
      cacheType,
    })

    // console.log("[readFile] 生成文件路径", {
    //   filepath: filepath ? filepath.substring(filepath.lastIndexOf('/') + 1) : null,
    //   fullPath: filepath
    // })

    if (fileQueueHas(filepath)) {
      // console.log("[readFile] 文件正在队列中处理，返回空", {
      //   filepath: filepath.substring(filepath.lastIndexOf('/') + 1)
      // })
      return ""
    }

    if (fs.existsSync(filepath)) {
      const fileUrl = `file://${filepath}`
      // console.log("[readFile] 文件存在，返回文件URL", {
      //   filepath: filepath.substring(filepath.lastIndexOf('/') + 1),
      //   fileUrl: fileUrl.substring(0, 100) + (fileUrl.length > 100 ? '...' : '')
      // })
      return fileUrl
    }

    // console.warn("[readFile] 文件不存在", {
    //   filepath: filepath.substring(filepath.lastIndexOf('/') + 1),
    //   fullPath: filepath
    // })
    return ""
  } catch (error) {
    // console.error("[readFile] 读取文件异常：", error)
    // console.error("[readFile] 异常参数：", {
    //   userId,
    //   url: url ? url.substring(0, 100) + (url.length > 100 ? '...' : '') : null,
    //   groupId,
    //   cacheType
    // })
    return ""
  }
}

const cleanupAllCacheFile = () => {
  safeCleanupFolder()
}

// 预留提供一个通用一点的clean fn，需要的时候可以直接call
const cleanupFile = (filepath) => {
  safeCleanupFolder(filepath)
}

const registerFileCache = () => {
  ipcMain.handle("readFile", readFile)
  ipcMain.on("saveFile", saveFile)
  ipcMain.on("saveFileFromNetwork", saveFileFromNetwork)
  ipcMain.on("cleanupAllCacheFile", cleanupAllCacheFile)
  ipcMain.on("cleanupFile", cleanupFile)
}

module.exports = { registerFileCache }
