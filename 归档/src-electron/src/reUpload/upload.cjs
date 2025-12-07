const fs = require("node:fs")
const path = require("node:path")
const OSS = require("ali-oss")
const COS = require("cos-nodejs-sdk-v5")
const ObsClient = require("esdk-obs-nodejs")
const { format } = require("date-fns")
const axios = require("axios")
const CryptoJS = require("crypto-js")
const { getMimeType } = require("./utils.cjs")
const https = require("https")

// 10M 以上文件需要分片
const minSize = 1024 * 1024 * 10

// 生成件路径
function generateFilePath(ossConfigType) {
  const date = format(new Date(), "yyyyMMdd")
  switch (ossConfigType) {
    case "1":
    case "3":
    case "4":
    case "5":
      return {
        AVATAR: "avatar",
        AVATAR_GROUP: "avatar_group",
        CHAT_IMAGE: `chat/${date}/image`,
        CHAT_RADIO: `chat/${date}/voice/mp3`,
        CHAT_VIDEO: `chat/${date}/shortvideo`,
        CHAT_FILE: `chat/${date}/file`,
      }
    case "0":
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
function generateUploadFilePath(ossConfigType, fileType) {
  const filePath = generateFilePath(ossConfigType)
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

// 加密字符串
function encryptString(targetStr) {
  const ENCRYPT_KEY = CryptoJS.enc.Utf8.parse("1234567887654321")
  const ENCRYPT_IV = CryptoJS.enc.Utf8.parse("1234567887654321")

  const src = CryptoJS.enc.Utf8.parse(targetStr)
  const result = CryptoJS.AES.encrypt(src, ENCRYPT_KEY, {
    iv: ENCRYPT_IV,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  })

  return result.ciphertext.toString().toLowerCase()
}

/**
 * 返回 url 中 pathname 不包含 第一个 / 的 url
 * 示例：https://abc.com/biz/system/getSystemConfig?abc=111 => system/getSystemConfig
 */
function filterUrlPathName(url) {
  const urlPathname = new URL(url).pathname
  const urlPathArr = urlPathname.split("/")

  return urlPathArr.slice(2).join("/") || ""
}

// 生成随机字符串
function generateRandomString(length) {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
  let result = ""
  const charactersLength = chars.length

  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * charactersLength))
  }

  return result
}

// 生成接口签名
function generateSignature(url, str) {
  const timestamp = Date.now()
  const param = timestamp + url + CryptoJS.MD5(str + timestamp)
  const nonce = generateRandomString(8)
  const slat = "Y0m1^@1k"
  const shaStr = CryptoJS.SHA1(`${slat}~${param}-${nonce}`)
  const signature = nonce.substring(0, 4) + shaStr + nonce.substring(4, 8)

  return {
    timestamp,
    signature,
  }
}

// 并发队列执行
function taskQueueLimit({ requestList, limits = 5, retryTimes = 3 }) {
  return new Promise((queueResolve, queueReject) => {
    // 定义执行队列，表示所有待执行的任务
    const requestListWrapperedQueue = []
    // 用于跟踪每个任务的 Promise
    const taskResults = []
    // 当前并发数
    let concurrentCount = 0
    // 中断控制标志
    let shouldAbort = false

    // 包裹 promise，并将相关信息重新包装放入请求队列
    const wrapPromise = (requestItem) => {
      return new Promise((resolve, reject) => {
        // 构建执行队列
        requestListWrapperedQueue.push({
          requestFn: requestItem,
          resolve,
          reject,
          remainRetryTime: retryTimes,
        })
      })
    }

    // 初始化任务队列
    const init = () => {
      for (const requestItem of requestList) {
        taskResults.push(wrapPromise(requestItem))
      }
    }

    // 启动初始并发任务数的任务
    const runInitialTasks = () => {
      for (let i = 0; i < Math.min(limits, requestList.length); i++) {
        runTask()
      }
    }

    // 取出任务并推送到执行器
    const runTask = () => {
      const task = requestListWrapperedQueue.shift()

      // 如果任务为空或需要中断，则不再执行任务
      if (!task) return

      runner(task)
    }

    // 执行器，负责执行任务
    const runner = (task) => {
      const { requestFn, resolve, reject, remainRetryTime } = task
      // 并发数 +1
      concurrentCount++
      // 执行任务
      requestFn()
        .then((res) => {
          // console.log("success")
          // 成功回调
          resolve(res)
        })
        .catch((error) => {
          // 判断是否还有重试次数
          if (remainRetryTime > 0) {
            // console.log("retry", JSON.stringify(error.message))
            // 重新放回队列并减少重试次数
            task.remainRetryTime--
            requestListWrapperedQueue.push(task)
          } else {
            // console.log("error", JSON.stringify(error.message))
            // 没有剩余次数则调用失败回调
            reject(error)
          }
        })
        .finally(() => {
          // 并发数 -1
          concurrentCount--
          // 执行下一个任务
          picker()
        })
    }

    // 调度下一个任务
    const picker = () => {
      if (concurrentCount < limits && requestListWrapperedQueue.length > 0) {
        runTask()
      }
    }

    // 强制中断任务执行
    const abort = () => {
      shouldAbort = true
      // 遍历所有未完成任务并 reject
      while (requestListWrapperedQueue.length > 0) {
        const task = requestListWrapperedQueue.shift()
        if (task) task.reject(new Error("Task aborted"))
      }
    }

    // 初始化和开始任务
    init()
    runInitialTasks()

    // 等待所有任务完成
    Promise.allSettled(taskResults)
      .then((results) => {
        if (!shouldAbort) {
          queueResolve(results) // 全部完成后 resolve
        } else {
          queueReject(new Error("Queue aborted")) // 队列被中断
        }
      })
      .catch((error) => queueReject(error))
  })
}

// 普通 MinIo 上传
async function uploadMediaWithMinIo(uploadParams) {
  const { ossConfigType, baseURL, publicKeyStr, tenantCode, addHeaders, localPath, file } = uploadParams

  // 文件路径
  const filePath = generateUploadFilePath(ossConfigType, file.type)
  // 配置请求
  const uploadInstance = axios.create({
    baseURL,
    timeout: 30000,
    httpsAgent: new https.Agent({
      rejectUnauthorized: false, // 忽略 SSL 证书验证
    }),
    headers: {
      ...addHeaders,
      osToken: encryptString(`${publicKeyStr}-${file.name}`),
      osFileName: file.name,
    },
  })
  // 根据请求地址添加验证签名
  uploadInstance.interceptors.request.use((config) => {
    if (config.url && tenantCode) {
      const requestUrl = filterUrlPathName(config.baseURL + config.url)
      const { signature, timestamp } = generateSignature(requestUrl, tenantCode)
      config.headers.set("signature", signature)
      config.headers.set("timestamp", timestamp)
    }

    return config
  })

  try {
    // 小文件上传
    if (file.size < minSize) {
      const uploadRes = await uploadInstance.postForm("/oss/file/upload", {
        bucketName: filePath,
        file: fs.createReadStream(localPath),
      })

      return uploadRes.data.data.uri
    }

    // 上传地址
    const bucketName = filePath
    // 获取 uploadId
    const getUploadIdRes = await uploadInstance.post(
      "/oss/file/multi/getId",
      {},
      {
        params: {
          bucketName,
          fileUri: file.name,
        },
      },
    )
    const uploadId = getUploadIdRes.data.data

    if (!uploadId) return

    // 分片上传
    const fragmentUpload = ({ fileStream, bucketName, fileName, partNumber, uploadId }) => {
      return uploadInstance.postForm(
        "/oss/file/multi/upload",
        { file: fileStream },
        { params: { bucketName, key: fileName, partNumber, uploadId } },
      )
    }
    // 分片大小
    const partSize = Math.ceil(minSize / 2)
    // 分片数量
    const partNums = Math.ceil(file.size / partSize)
    // 分片任务列表
    const partTaskList = []
    // 创建分片队列
    for (let i = 1; i <= partNums; i++) {
      partTaskList.push(() =>
        fragmentUpload({
          fileStream: fs.createReadStream(localPath, {
            start: (i - 1) * partSize,
            end: Math.min(i * partSize - 1, file.size - 1),
          }),
          bucketName,
          fileName: file.name,
          partNumber: i,
          uploadId,
        }),
      )
    }
    // 执行分片队列
    const uploadRes = await taskQueueLimit({
      requestList: partTaskList,
    })
    // 判断是否全部上传成功
    const allFulfilled = uploadRes.every((item) => item.status === "fulfilled")

    // 只要不是全部成功就为失败
    if (!allFulfilled) return

    // 获取所有分片数据
    const eTagList = uploadRes.map((item) => {
      const eTagItem = item.value.data.data

      return {
        tag: eTagItem.etag,
        partNumber: eTagItem.partNumber,
      }
    })
    // 所有任务完成，执行合并
    const uploadCompleteRes = await uploadInstance.post("/oss/file/multi/complete", {
      bucketName,
      eTagList,
      fileUri: file.name,
      uploadId,
    })

    return uploadCompleteRes.data.data.uri
  } catch (e) {
    console.log(e)
    return
  }
}

// 阿里云上传
async function uploadMediaWithAliYun(uploadParams) {
  const { stsConfig, ossConfigType, bucketName, endPoint, localPath, file } = uploadParams

  if (!stsConfig) return

  // 初始化阿里云上传
  const aliyunClient = new OSS({
    accessKeyId: stsConfig.accessKeyId,
    accessKeySecret: stsConfig.accessKeySecret,
    secure: true,
    stsToken: stsConfig.securityToken, // 从STS服务获取的安全令牌（SecurityToken）。
    bucket: bucketName, // 填写Bucket名称。
    endpoint: endPoint,
  })
  // 文件路径
  const filePath = generateUploadFilePath(ossConfigType, file.type)
  // 上传地址
  const uploadPath = `${filePath}/${file.name}`
  // 上传配置
  const uploadOptions = {
    // 设置并发上传的分片数量。
    parallel: 5,
    // 设置分片大小。默认值为 1 MB，最小值为100 KB。
    partSize: Math.ceil(minSize / 2),
    headers: {
      // 指定该Object被下载时的网页缓存行为。
      "Cache-Control": "no-cache",
      // 指定该Object被下载时的内容编码格式。
      "Content-Encoding": "utf-8",
      // 指定过期时间，单位为毫秒。
      Expires: "30000",
    },
  }

  try {
    // 小文件上传
    if (file.size < minSize) {
      const putRes = await aliyunClient.put(uploadPath, path.normalize(localPath))

      return putRes.url
    }

    // 大文件上传
    await aliyunClient.multipartUpload(uploadPath, path.normalize(localPath), uploadOptions)
    const uploadRes = await aliyunClient.head(uploadPath)

    return uploadRes?.res?.requestUrls[0]
  } catch (e) {
    console.log(e)
    return
  }
}

// 腾讯云上传
async function uploadMediaWithTencent(uploadParams) {
  const { stsConfig, ossConfigType, bucketName, endPoint, regionId, localPath, file } = uploadParams

  if (!stsConfig) return

  // 初始化腾讯云上传
  const tencentClinent = new COS({
    UseAccelerate: Boolean(endPoint), // 指定 true，使用全球加速域名请求
    SecretId: stsConfig.accessKeyId, // sts服务下发的临时 secretId
    SecretKey: stsConfig.accessKeySecret, // sts服务下发的临时 secretKey
    SecurityToken: stsConfig.securityToken, // sts服务下发的临时 SessionToken
  })
  // 文件路径
  const filePath = generateUploadFilePath(ossConfigType, file.type)
  // 上传地址
  const uploadPath = `${filePath}/${file.name}`

  try {
    const uploadRes = await tencentClinent.putObject({
      Bucket: bucketName,
      Region: regionId,
      Key: uploadPath,
      Body: fs.createReadStream(localPath), // 要上传的文件对象。
      SliceSize: minSize * 1000, // 触发分块上传的阈值，超过10MB使用分块上传，非必须
    })

    return `https://${uploadRes.Location}`
  } catch (e) {
    console.log(e)
    return
  }
}

// 华为云上传
async function uploadMediaWithHuaWei(uploadParams) {
  const { stsConfig, ossConfigType, bucketName, endPoint, customDomainGet, customDomainPut, localPath, file } =
    uploadParams

  if (!stsConfig) return

  // 是否开启加速
  const isCName = Boolean(customDomainPut)
  // 初始化华为云上传
  const huaweiClient = new ObsClient({
    access_key_id: stsConfig.accessKeyId, // 访问密钥中的AK。
    secret_access_key: stsConfig.accessKeySecret, // 访问密钥中的SK。
    security_token: stsConfig.securityToken, // 临时 SessionToken
    server: isCName ? customDomainPut : endPoint, // 连接OBS的服务地址。可包含协议类型、域名、端口号。示例：https://your-endpoint:443。
    is_cname: isCName, // 是否通过自定义域名访问OBS服务。默认为false。
  })
  // 文件路径
  const filePath = generateUploadFilePath(ossConfigType, file.type)
  // 上传地址
  const uploadPath = `${filePath}/${file.name}`
  // 100M 以上文件需要分片
  const fragmentSize = 100 * 1024 * 1024

  try {
    // const uploadRes = await huaweiClient.putObject({
    //   Bucket: bucketName,
    //   Key: uploadPath,
    //   SourceFile: path.normalize(localPath), // 要上传的文件对象。
    // })

    // 获取 uploadId
    const initRes = await huaweiClient.initiateMultipartUpload({
      Bucket: bucketName,
      Key: uploadPath,
    })

    let uploadId = ""

    if (initRes.CommonMsg.Status < 300) {
      uploadId = initRes.InterfaceResult.UploadId
    } else {
      return
    }

    // 分片数量
    const partNums = Math.ceil(file.size / fragmentSize)
    // 分片任务列表
    const partTaskList = []
    // 创建分片队列
    for (let i = 1; i <= partNums; i++) {
      partTaskList.push(
        () =>
          new Promise((resolve, reject) => {
            huaweiClient
              .uploadPart({
                Bucket: bucketName,
                Key: uploadPath,
                PartNumber: i,
                UploadId: uploadId,
                SourceFile: path.normalize(localPath),
                Offset: (i - 1) * fragmentSize,
                PartSize: fragmentSize,
              })
              .then((res) => {
                if (res.CommonMsg.Status < 300) {
                  resolve({ ETag: res.InterfaceResult.ETag, PartNumber: i })
                } else {
                  reject({ code: res.CommonMsg.Code, message: res.CommonMsg.Message })
                }
              })
              .catch((err) => reject(err))
          }),
      )
    }
    // 执行分片队列
    const uploadRes = await taskQueueLimit({ requestList: partTaskList })
    // 判断是否全部上传成功
    const allFulfilled = uploadRes.every((item) => item.status === "fulfilled")

    // 只要不是全部成功就为失败
    if (!allFulfilled) return

    // 获取所有分片数据
    const eTagList = uploadRes.map((item) => item.value)
    // 分片排序
    eTagList.sort((a, b) => a.PartNumber - b.PartNumber)
    // 所有任务完成，执行合并
    const completeRes = await huaweiClient.completeMultipartUpload({
      Bucket: bucketName,
      Key: uploadPath,
      UploadId: uploadId,
      Parts: eTagList,
    })

    // 合并完成
    if (completeRes.CommonMsg.Status < 300) {
      if (isCName) return `${customDomainGet}/${uploadPath}`

      return `https://${bucketName}.${endPoint.replace(/^https?:\/\//, "")}/${uploadPath}`
    }

    return
  } catch (e) {
    console.log(e)
    return
  }
}

// 文件上传
async function uploadMedia(uploadConfig) {
  const { localPath } = uploadConfig

  if (!localPath || !fs.existsSync(localPath)) return

  // 获取文件的详细信息
  const fileStats = fs.statSync(localPath)
  // 获取文件名（不包含路径）
  const fileName = path.basename(localPath)
  // 获取 MIME 类型
  const fileMime = getMimeType(fileName)
  // 文件类型 - image / video
  const fileType = fileMime?.toLowerCase().split("/", 1)[0]
  // 组装 file 参数
  const file = { name: fileName, type: fileType, size: fileStats.size }
  // 上传配置 stsConfig, ossConfigType, bucketName, endPoint, regionId, customDomainGet, customDomainPut, localPath, baseURL, publicKeyStr, tenantCode, addHeaders, file
  const paramsOptions = { ...uploadConfig, file }

  try {
    // 不同上传方式
    switch (uploadConfig.ossConfigType) {
      case "0":
        return await uploadMediaWithMinIo(paramsOptions)
      case "1":
        return await uploadMediaWithAliYun(paramsOptions)
      case "3":
        return await uploadMediaWithTencent(paramsOptions)
      case "4":
        return await uploadMediaWithHuaWei(paramsOptions)
    }
  } catch (e) {
    console.log(e)
    return
  }
}

module.exports = { uploadMedia }
