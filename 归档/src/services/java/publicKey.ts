import { format } from "date-fns"
import md5 from "md5"
import Storage from "store"

import { DEFAULT_BUCKET_NAME_PREFIX, OssStorage } from "~/constant"
import type { GetPublicKeyFunction, ImageInfo, MultiUploadCompleteFn, PublicKeyEncryptFunction } from "~/services/api"
import { MultiGetIdFunction, MultiUploadFn, UploadImageParams } from "~/services/api"
import { getSTSToken, getThirdPartyOssConfig } from "~/services/java/oss"
import { OSS_CONFIG_TYPE, ThirdPartyOssConfig } from "~/services/java/oss-sdk/type"
import { asyncTaskQueueLimit, generateFileName, generateOsTokenAndName, handleHttpUrl, TaskFuntion } from "~/utils"
import { encrypt } from "~/utils/encrypt"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"

import { authClient, publicKeyClient } from "./clients"
import { encryptPassword } from "./login"

/**
 * 公钥获取
 *
 * @returns 图片信息
 */
export const getPublicKey: GetPublicKeyFunction = async () => {
  return publicKeyClient.publicKey.getPublicKey("/public-key/getKey")
}

/**
 * 公钥加密
 *
 * @param source 需要加密的值
 * @returns 获取到的用户令牌
 */
export const publicKeyEncrypt: PublicKeyEncryptFunction = async (source: string) => {
  const salt = await authClient.login.generateEncryptKeyV2()

  return encryptPassword(salt, source)
}

/**
 * 上传图片
 *
 * @returns 图片信息
 * @param args
 */
export const uploadImage = async (args: UploadImageParams) => {
  const uploadImageWithAliYun = async (config: ThirdPartyOssConfig, args: UploadImageParams) => {
    const { file } = args
    const { CHAT_IMAGE } = generateFileName()
    let fileName = ""
    try {
      if (file.name && file.name.length > 400) {
        fileName = file.name.slice(0, 400)
      } else {
        fileName = file.name
      }

      const uploadName = args.name || fileName
      // const res = await config.client.put(`${args.name || fileName}?t=${Date.now()}`, file)
      const res = await config.client.put(`${uploadName}`, file)

      // 缩略图图片名称
      // const extensionIndex = uploadName.lastIndexOf(".")
      // let thumbnailUploadName = uploadName

      // if (extensionIndex !== -1) {
      //   const prefix = uploadName.slice(0, extensionIndex)
      //   const extension = uploadName.slice(extensionIndex)
      //   thumbnailUploadName = prefix + "_thumbnailU" + extension
      // }

      const thumbnail = (file as any).compreesFile
        ? await config.client.put(`${CHAT_IMAGE}/${(file as any).compreesFile.name}`, (file as any).compreesFile)
        : res //上传图片后缀名不能有时间戳

      return {
        path: res.url,
        size: file.size,
        // 图片压缩需遵循 aliyun 图片缩放规则： https://help.aliyun.com/document_detail/44688.html?spm=a2c4g.44686.0.0.691924cbKROD9k#li-llf-951-r0b
        thumbnailUri: thumbnail.url,
      }
    } catch (e: any) {
      console.error(e, "e")
      delayLogReport(
        "媒体文件上传失败 - AliYun",
        {
          attachContent: `触发方法 - uploadImageWithAliYun`,
          file,
          fileName: fileName,
          fileSize: file.size,
          fileType: file.type,
          error: e,
        },
        LOG_TYPE.SHORT_CONNECT,
      )
      throw new Error("媒体文件上传失败 - AliYun")
    }
  }

  const uploadImageWithTencentYun = async (config: ThirdPartyOssConfig, args: UploadImageParams) => {
    const { file } = args
    let fileName = ""
    const { CHAT_IMAGE } = generateFileName()
    try {
      if (file.name && file.name.length > 400) {
        fileName = file.name.slice(0, 400)
      } else {
        fileName = file.name
      }

      const uploadName = args.name || fileName

      // 缩略图图片名称
      // const extensionIndex = uploadName.lastIndexOf(".")
      // let thumbnailUploadName = uploadName

      // if (extensionIndex !== -1) {
      //   const prefix = uploadName.slice(0, extensionIndex)
      //   const extension = uploadName.slice(extensionIndex)
      //   thumbnailUploadName = prefix + "_thumbnailU" + extension
      // }

      const httpConfig = Storage.get(OssStorage.HTTP_NETWORK)

      const url = await new Promise((resolve, reject) => {
        config.client.uploadFile(
          {
            Bucket: httpConfig.data.oss_config_bucket_name,
            Region: httpConfig.data.oss_config_region_id,
            Key: uploadName,
            Body: file, // 要上传的文件对象。
            SliceSize: 1024 * 1024 * 10000, // 触发分块上传的阈值，超过10MB使用分块上传，非必须
          },
          function (err: any, data: any) {
            console.log("上传结束", err || data)

            if (err) {
              reject(err)
            } else {
              const httpsUrl = handleHttpUrl(data.Location)
              resolve(httpsUrl)
            }
          },
        )
      })

      const thumbnail = !(file as any).compreesFile
        ? url
        : await new Promise((resolve, reject) => {
            config.client.uploadFile(
              {
                Bucket: httpConfig.data.oss_config_bucket_name,
                Region: httpConfig.data.oss_config_region_id,
                Key: `${CHAT_IMAGE}/${(file as any).compreesFile.name}`,
                Body: (file as any).compreesFile, // 要上传的文件对象。
                SliceSize: 1024 * 1024 * 10000, // 触发分块上传的阈值，超过10MB使用分块上传，非必须
              },
              function (err: any, data: any) {
                console.log("上传结束", err || data)

                if (err) {
                  reject(err)
                } else {
                  const httpsUrl = handleHttpUrl(data.Location)
                  resolve(httpsUrl)
                }
              },
            )
          })

      return {
        path: url,
        size: file.size,
        thumbnailUri: thumbnail,
      }
    } catch (e: any) {
      console.error(e, "e")
      delayLogReport(
        "媒体文件上传失败 - TencentYun",
        {
          attachContent: `触发方法 - uploadImageWithTencentYun`,
          file,
          fileName: fileName,
          fileSize: file.size,
          fileType: file.type,
          error: e,
        },
        LOG_TYPE.SHORT_CONNECT,
      )
      throw new Error("媒体文件上传失败 - TencentYun")
    }
  }

  const uploadImageWithMinIo = async (args: UploadImageParams): Promise<ImageInfo | undefined> => {
    const { file, onProgress, addHeaders } = args
    const { formatName, publicKeyStr } = await generateOsTokenAndName(file, file.name)
    const encodedFileName = encodeURIComponent(formatName)
    const { CHAT_IMAGE } = generateFileName()

    try {
      const {
        uri: path,
        size,
        thumbnailUri,
      } = await publicKeyClient.file.upload(CHAT_IMAGE, file, onProgress, {
        ...addHeaders,
        osToken: encrypt(`${publicKeyStr}-${encodedFileName}`),
        osFileName: encodedFileName,
      })

      return { path, size, thumbnailUri }
    } catch (e) {
      console.error(e, "e")
      delayLogReport(
        "媒体文件上传失败 - MINIO",
        {
          attachContent: `触发方法 - uploadImageWithMinIo`,
          fileName: CHAT_IMAGE,
          fileSize: file.size,
          fileType: file.type,
          error: e,
        },
        LOG_TYPE.SHORT_CONNECT,
      )
      throw new Error("媒体文件上传失败 - MINIO")
    }
  }

  const uploadImageWithHuaWei = async (config: ThirdPartyOssConfig, args: UploadImageParams) => {
    const { file, name } = args
    const { CHAT_IMAGE } = generateFileName()

    let uploadName = name

    if (!uploadName) {
      uploadName = `${CHAT_IMAGE}/${file.name}`
    }

    const httpConfig = Storage.get(OssStorage.HTTP_NETWORK)
    // 桶名称
    const bucketName = httpConfig.data?.oss_obs_bucket_name
    // 100M 以上文件需要分片
    const fragmentSize = 100 * 1024 * 1024

    try {
      // const uploadRes = await config.client.putObject({
      //   Bucket: bucketName,
      //   // 上传地址是相对路径，最前面不能有 /
      //   Key: uploadName,
      //   SourceFile: file,
      // })
      //
      // let pathUrl = ""
      //
      // if (uploadRes.CommonMsg.Status < 300) {
      //   pathUrl = getHuaWeiUploadUrl(uploadName)
      // } else {
      //   instantLogReport(
      //     "媒体文件上传失败 - 华为云",
      //     { attachContent: `触发方法 - uploadImageWithHuaWei`, file, content: uploadRes },
      //     LOG_TYPE.SHORT_CONNECT,
      //   )
      //   throw new Error("媒体文件上传失败 - 华为云")
      // }

      // 获取 uploadId
      const initRes = await config.client.initiateMultipartUpload({
        Bucket: bucketName,
        Key: uploadName,
      })

      let uploadId = ""

      if (initRes.CommonMsg.Status < 300) {
        uploadId = initRes.InterfaceResult.UploadId
      } else {
        delayLogReport(
          "媒体文件上传失败 - 华为云",
          { attachContent: `触发方法 - uploadImageWithHuaWei`, file, error: initRes },
          LOG_TYPE.SHORT_CONNECT,
        )
        throw new Error("媒体文件上传失败 - 华为云")
      }

      // 分片数量
      const partNums = Math.ceil(file.size / fragmentSize)
      // 分片任务列表
      const partTaskList: TaskFuntion<{ PartNumber: number; ETag: string }>[] = []
      // 创建分片队列
      for (let i = 1; i <= partNums; i++) {
        partTaskList.push(
          () =>
            new Promise((resolve, reject) => {
              config.client
                .uploadPart({
                  Bucket: bucketName,
                  Key: uploadName,
                  PartNumber: i,
                  UploadId: uploadId,
                  SourceFile: file,
                  Offset: (i - 1) * fragmentSize,
                  PartSize: fragmentSize,
                })
                .then((res: any) => {
                  if (res.CommonMsg.Status < 300) {
                    resolve({ ETag: res.InterfaceResult.ETag, PartNumber: i })
                  } else {
                    reject({ code: res.CommonMsg.Code, message: res.CommonMsg.Message })
                  }
                })
                .catch((err: any) => reject(err))
            }),
        )
      }
      // 执行分片队列
      const uploadRes: any = await asyncTaskQueueLimit({ requestList: partTaskList })
      // 判断是否全部上传成功
      const allFulfilled = uploadRes.every((item: any) => item.status === "fulfilled")

      // 只要不是全部成功就为失败
      if (!allFulfilled) {
        delayLogReport(
          "媒体文件上传失败 - 华为云",
          { attachContent: `触发方法 - uploadImageWithHuaWei`, file, error: "分片上传失败" },
          LOG_TYPE.SHORT_CONNECT,
        )
        throw new Error("媒体文件上传失败 - 华为云")
      }

      console.log(uploadRes)
      // 获取所有分片数据
      const eTagList = uploadRes.map((item: any) => item.value)
      // 分片排序
      eTagList.sort((a: any, b: any) => a.PartNumber - b.PartNumber)
      // 所有任务完成，执行合并
      const completeRes = await config.client.completeMultipartUpload({
        Bucket: bucketName,
        Key: uploadName,
        UploadId: uploadId,
        Parts: eTagList,
      })

      // 合并完成
      if (completeRes.CommonMsg.Status < 300) {
        const pathUrl = getHuaWeiUploadUrl(uploadName)
        console.log(pathUrl, "pathUrl")

        // 没有预览图直接返回
        if (!(file as any).compreesFile) {
          return { path: pathUrl, size: file.size, thumbnailUri: pathUrl }
        }

        const thumbUploadName = `${CHAT_IMAGE}/${(file as any).compreesFile.name}`
        // 上传预览图
        const thumbnailUploadRes = await config.client.putObject({
          Bucket: bucketName,
          Key: thumbUploadName,
          SourceFile: (file as any).compreesFile,
        })
        const thumbnailUrl = getHuaWeiUploadUrl(thumbUploadName)

        if (thumbnailUploadRes.CommonMsg.Status < 300) {
          return {
            path: pathUrl,
            size: file.size,
            thumbnailUri: thumbnailUrl,
          }
        } else {
          return {
            path: pathUrl,
            size: file.size,
            thumbnailUri: pathUrl,
          }
        }
      } else {
        delayLogReport(
          "媒体文件上传失败 - 华为云",
          { attachContent: `触发方法 - uploadImageWithHuaWei`, file, content: "分片合并失败", error: completeRes },
          LOG_TYPE.SHORT_CONNECT,
        )
        throw new Error("媒体文件上传失败 - 华为云")
      }
    } catch (e: any) {
      delayLogReport(
        "媒体文件上传失败 - 华为云",
        { attachContent: `触发方法 - uploadImageWithHuaWei`, file, content: e },
        LOG_TYPE.SHORT_CONNECT,
      )
      throw new Error("媒体文件上传失败 - 华为云")
    }
  }

  const ossConfig = Storage.get(OssStorage.HTTP_NETWORK)
  const ossConfigType = ossConfig?.data?.oss_config_type as OSS_CONFIG_TYPE

  switch (ossConfigType) {
    case OSS_CONFIG_TYPE.ALIYUN:
    case OSS_CONFIG_TYPE.TENCENT:
    case OSS_CONFIG_TYPE.HUAWEI: {
      // 上传前更新一次STSToken
      const getSTSTokenRes = await getSTSToken()

      if (!getSTSTokenRes) return

      const config = await getThirdPartyOssConfig()

      if (!config) {
        return { path: "", size: 0, thumbnailUri: "" }
      }

      if (ossConfigType === OSS_CONFIG_TYPE.ALIYUN) {
        return uploadImageWithAliYun(config, args)
      } else if (ossConfigType === OSS_CONFIG_TYPE.TENCENT) {
        return uploadImageWithTencentYun(config, args)
      } else if (ossConfigType === OSS_CONFIG_TYPE.HUAWEI) {
        return uploadImageWithHuaWei(config, args)
      }

      break
    }
    case OSS_CONFIG_TYPE.MINIO: {
      return uploadImageWithMinIo(args)
    }
    default:
      return { path: "", size: 0, thumbnailUri: "" }
  }
}

export const fileMultiGetId: MultiGetIdFunction = async (file, fileType, onProgress) => {
  const date = format(new Date(), "yyyyMMdd")

  const md5Name = `${md5(`${date.valueOf()}${file.name}`)}.${fileType}`

  const bucketName = `/${DEFAULT_BUCKET_NAME_PREFIX}/${date}/file`
  const { publicKeyStr } = await generateOsTokenAndName(file, md5Name)
  const osToken = encrypt(`${publicKeyStr}-${md5Name}`)
  const uploadId = await publicKeyClient.file.fileMultiGetId(bucketName, md5Name, onProgress, {
    osToken,
    osFileName: md5Name,
    accept: "*/*",
    "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
  })

  return { uploadId, md5Name, bucketName, osToken }
}

export const multiUpload: MultiUploadFn = async (uploadId, bucketName, osFileName, partNumber, file, osToken) => {
  const { etag, partNumber: partNumberFromSever } = await publicKeyClient.file.multiUpload({
    path: bucketName,
    key: osFileName,
    file,
    partNumber,
    uploadId,
    addHeaders: {
      osToken,
      osFileName: osFileName,
    },
  })

  return { etag, partNumberFromSever }
}

export const multiUploadComplete: MultiUploadCompleteFn = async (
  uploadId,
  bucketName,
  osFileName,
  osToken,
  eTagList,
) => {
  return publicKeyClient.file.multiUploadComplete({
    path: bucketName,
    uploadId,
    eTagList,
    fileUri: osFileName,
    addHeaders: {
      osToken,
      osFileName: osFileName,
    },
  })
}

// 返回华为云访问节点
export const getHuaWeiUploadUrl = (uploadPath: string) => {
  const httpConfig = Storage.get(OssStorage.HTTP_NETWORK)
  // 桶名称
  const bucketName = httpConfig.data?.oss_obs_bucket_name
  // 加速下载域名
  const customDomainGet = httpConfig.data?.oss_obs_custom_domain_get
  // 请求节点
  const endPoint = httpConfig.data?.oss_obs_end_point
  // 是否开启加速
  const isCName = Boolean(customDomainGet)
  // 上传地址
  const pathHttp = isCName ? customDomainGet : `https://${bucketName}.${endPoint.replace(/^https?:\/\//, "")}`

  return `${pathHttp}/${uploadPath}`
}
