import { Upload } from "@aws-sdk/lib-storage"
import { format } from "date-fns"
import { useCallback } from "react"
import Storage from "store"

import { MAX_FILE_SLICE_SIZE, OssStorage } from "~/constant"
import { FileMessageType } from "~/entities"
import type { CONVERSATION_TYPE } from "~/proto"
import { FileMessageObject, ImageMessageObject, VideoMessageObject } from "~/proto"
import { publicKey } from "~/services"
import { ETag, FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { getSTSToken, getThirdPartyOssConfig } from "~/services/java/oss"
import { MultipleUploadTypes, OSS_CONFIG_TYPE, ThirdPartyOssConfig } from "~/services/java/oss-sdk/type"
import { getHuaWeiUploadUrl, multiUpload, multiUploadComplete } from "~/services/java/publicKey"
import { messagesModule, updateMessage } from "~/StateManager"
import {
  checkIsImageType,
  checkIsVideoType,
  encryptFile,
  EntityId,
  forceIdentifyFileType,
  generateFileName,
  generateUniqueFileName,
  generateUploadFilePath,
  handleHttpUrl,
  loadVideoInfo,
  TaskFuntion,
  taskQueueLimit,
} from "~/utils"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"
import { useWebSocket } from "~/websocket"

import { useUpsertOneMessage } from "./messages"
import { useFlashToast } from "./toasts"
import { useCreateMessage } from "./useCreateMessage"

type MultiUploadResponse = { etag: string; partNumberFromSever: number }

export const useUploadingCallback = () => {
  const upsertMessage = useUpsertOneMessage()

  return (progress: number, message?: FileMessageType) => {
    const updatedMessage = {
      ...message,
      body: {
        ...message?.body,
        progress,
        uploadStatus: progress === 1 ? FileUploadOrDownloadStatus.SUCCESS : FileUploadOrDownloadStatus.PENDING,
      },
    } as unknown as FileMessageType

    upsertMessage(updatedMessage)

    messagesModule.dispatch(
      updateMessage({
        conversationId: updatedMessage.conversationId,
        id: updatedMessage.id,
        properties: { ...updatedMessage },
      }),
    )
  }
}
/**
 * 返回用于发送文件消息的函数
 *
 * @returns 用于发送文件消息的函数
 */
export const useSendFileMessage = () => {
  const createMessage = useCreateMessage()
  const { enqueueSendFileMessage } = useWebSocket()
  const flashToast = useFlashToast()

  return useCallback(
    async ({
      conversationType,
      targetId,
      file,
      isMediaFile,
      enqueue = false,
      imgInfo,
      localPath,
    }: {
      conversationType: CONVERSATION_TYPE
      targetId: EntityId
      file: File
      isMediaFile?: boolean
      fileType?: string
      enqueue?: boolean
      imgInfo?: ImageMessageObject
      localPath?: string
    }) => {
      const messageRes: any = await createMessageCopy(file, isMediaFile, imgInfo, localPath)

      // 视频加载失败，不支持该视频，提示不支持
      if (messageRes?.type === "error") {
        flashToast(messageRes.message)

        return
      }

      const message = createMessage(conversationType, targetId, messageRes)

      if (enqueue) {
        enqueueSendFileMessage(message, file)
      }

      return message
    },
    [createMessage, enqueueSendFileMessage],
  )
}

/**
 * 分片上传
 */
export const useSendFileWithMultipleFragment = () => {
  const multipleWithAliYun = async (
    config: ThirdPartyOssConfig,
    { message, file, fileName, uploadingCallback, errorCallback, uploadCompleteCallback }: MultipleUploadTypes,
  ) => {
    // 10M 以上文件需要分片
    const minimumSize = MAX_FILE_SLICE_SIZE * 2
    const headers = {
      // 指定该Object被下载时的网页缓存行为。
      "Cache-Control": "no-cache",
      // 指定该Object被下载时的名称。
      // "Content-Disposition": "example.txt",
      // 指定该Object被下载时的内容编码格式。
      "Content-Encoding": "utf-8",
      // 指定过期时间，单位为毫秒。
      Expires: "30000",
    }
    const options = {
      // 获取分片上传进度、断点和返回值。
      progress: (p: number, cpt: any, res: any) => {
        // 获取上传进度。
        uploadingCallback?.(p, message)

        if (p === 1) {
          uploadCompleteCallback?.({
            ...message,
            body: {
              ...message?.body,
              // 处理掉所有无效后缀
              path: res.requestUrls[0].split("?")[0],
              progress: p,
              uploadStatus: FileUploadOrDownloadStatus.SUCCESS,
            },
          } as FileMessageType)
        }
      },
      // 设置并发上传的分片数量。
      parallel: 5,
      // 设置分片大小。默认值为1 MB，最小值为100 KB。
      partSize: MAX_FILE_SLICE_SIZE,
      headers,
    }
    const { CHAT_FILE } = generateFileName()

    try {
      if (file.size < minimumSize) {
        const res = await config.client.put(`${CHAT_FILE}/${fileName}`, file, options)

        uploadCompleteCallback?.({
          ...message,
          body: {
            ...message?.body,
            path: res?.res?.requestUrls[0],
            progress: 1,
            uploadStatus: FileUploadOrDownloadStatus.SUCCESS,
          },
        } as FileMessageType)
      } else {
        await config.client.multipartUpload(`${CHAT_FILE}/${fileName}`, file, options)
      }
    } catch (error) {
      delayLogReport("文件上传阿里云失败-multipleWithAliYun", { message, error }, LOG_TYPE.SHORT_CONNECT)
      errorCallback?.()
    }
  }

  const multipleWithTencentYun = async (
    config: ThirdPartyOssConfig,
    { message, file, fileName, uploadCompleteCallback, errorCallback, uploadingCallback }: MultipleUploadTypes,
  ) => {
    const { CHAT_FILE } = generateFileName()

    const httpConfig = Storage.get(OssStorage.HTTP_NETWORK)

    return new Promise((resolve, reject) => {
      config.client.uploadFile(
        {
          Bucket: httpConfig.data.oss_config_bucket_name,
          Region: httpConfig.data.oss_config_region_id,
          Key: `${CHAT_FILE}/${fileName}`,
          Body: file, // 要上传的文件对象。
          SliceSize: 1024 * 1024 * 10000, // 触发分块上传的阈值，超过10MB使用分块上传，非必须
          onProgress: function (progressData: any) {
            uploadingCallback?.(progressData.percent, message)
          },
        },
        function (error: any, data: any) {
          // console.log("上传结束", err || data)

          if (error) {
            reject(error)
            delayLogReport("文件上传腾讯云失败-multipleWithTencentYun", { message, error }, LOG_TYPE.SHORT_CONNECT)
            errorCallback?.()
          } else {
            uploadCompleteCallback?.({
              ...message,
              body: {
                ...message?.body,
                path: handleHttpUrl(data.Location),
                progress: 1,
                uploadStatus: FileUploadOrDownloadStatus.SUCCESS,
              },
            } as FileMessageType)
            resolve(data)
          }
        },
      )
    })
  }

  const multipleWithMinIo = async ({
    message,
    file,
    fileType,
    fileName,
    uploadingCallback,
    uploadCompleteCallback,
    errorCallback,
  }: MultipleUploadTypes) => {
    // 获取 uploadId
    const { uploadId, bucketName, md5Name, osToken } = await publicKey.fileMultiGetId(file, fileType)
    // 分片数量
    const partNums = Math.ceil(file.size / MAX_FILE_SLICE_SIZE)
    // 分片任务列表
    const partTaskList: TaskFuntion<MultiUploadResponse>[] = []
    // 分片任务完成列表
    const eTagList: ETag[] = []
    // 创建分片队列
    for (let i = 1; i <= partNums; i++) {
      partTaskList.push(() =>
        multiUpload(
          uploadId,
          bucketName,
          md5Name,
          i,
          new File([file.slice((i - 1) * MAX_FILE_SLICE_SIZE, i * MAX_FILE_SLICE_SIZE)], md5Name),
          osToken,
        ),
      )
    }
    // 并发队列执行
    taskQueueLimit<MultiUploadResponse>({
      requestList: partTaskList,
      successFn: (res) => {
        eTagList.push({ tag: res.etag, partNumber: res.partNumberFromSever })
        uploadingCallback(eTagList.length / partNums, message)
      },
      errorFn: (error) => {
        console.log(error)
      },
      callback: async () => {
        // 分片上传完成
        if (eTagList.length === partNums) {
          eTagList.sort((a, b) => a.partNumber - b.partNumber)

          try {
            const res = await multiUploadComplete(uploadId, bucketName, md5Name, osToken, eTagList)

            // 合并完成
            if (res) {
              uploadCompleteCallback({
                ...message,
                body: {
                  ...message?.body,
                  path: res?.uri,
                  progress: 1,
                  uploadStatus: FileUploadOrDownloadStatus.SUCCESS,
                },
              } as FileMessageType)

              return
            }
          } catch (error) {
            console.log(error)
            errorCallback()
          }
        } else {
          // 分片上传或合并失败
          errorCallback()
        }
      },
    })
  }

  // TODO AWS 暂时不处理
  const multipleWithAWS = async (config: ThirdPartyOssConfig, file: File) => {
    const httpConfig = Storage.get(OssStorage.HTTP_NETWORK)

    if (!httpConfig) return

    try {
      const date = format(new Date(), "yyyyMMdd")
      const parallelUploads3 = new Upload({
        client: config.client,
        params: {
          // Bucket: httpConfig.data.oss_config_bucket_name,
          Bucket: "im",
          // 路径 + 文件名s
          Key: `/chat/${date.valueOf()}/file/${file.name}`,
          Body: file,
        },

        // tags: [
        //   /*...*/
        // ], // optional tags
        // queueSize: 4, // optional concurrency configuration
        // partSize: 1024 * 1024 * 5, // optional size of each part, in bytes, at least 5MB
        // leavePartsOnError: false, // optional manually handle dropped parts
      })

      await parallelUploads3.done()
    } catch (e) {
      console.log(e)
    }
  }

  // 华为云存储
  const multipleWithHuaWei = async (
    config: ThirdPartyOssConfig,
    {
      message,
      file,
      fileType,
      fileName,
      uploadingCallback,
      uploadCompleteCallback,
      errorCallback,
    }: MultipleUploadTypes,
  ) => {
    const filePath = generateUploadFilePath(file.type?.toLowerCase().split("/", 1)[0])
    const httpConfig = Storage.get(OssStorage.HTTP_NETWORK)

    if (!httpConfig) return

    const uploadFilePath = `${filePath}/${fileName}`
    const bucketName = httpConfig.data?.oss_obs_bucket_name
    // 100M 以上文件需要分片
    const fragmentSize = 100 * 1024 * 1024

    try {
      // if (file.size < fragmentSize) {
      //   const res = await config.client.putObject({
      //     Bucket: bucketName,
      //     Key: uploadFilePath,
      //     SourceFile: file,
      //     ProgressCallback: (upload: number, total: number) => uploadingCallback?.(upload / total, message),
      //   })
      //
      //   if (res.CommonMsg.Status < 300) {
      //     const pathUrl = getHuaWeiUploadUrl(uploadFilePath)
      //
      //     uploadCompleteCallback?.({
      //       ...message,
      //       body: {
      //         ...message?.body,
      //         path: pathUrl,
      //         progress: 1,
      //         uploadStatus: FileUploadOrDownloadStatus.SUCCESS,
      //       },
      //     } as FileMessageType)
      //   } else {
      //     instantLogReport("文件上传华为云失败-multipleWithHuaWei", { message, error: res }, LOG_TYPE.SHORT_CONNECT)
      //     errorCallback?.()
      //   }
      //
      //   return
      // }

      // 获取 uploadId
      const initRes = await config.client.initiateMultipartUpload({
        Bucket: bucketName,
        Key: uploadFilePath,
      })

      let uploadId = ""

      if (initRes.CommonMsg.Status < 300) {
        uploadId = initRes.InterfaceResult.UploadId
      } else {
        delayLogReport("文件上传华为云失败-multipleWithHuaWei", { message, error: initRes }, LOG_TYPE.SHORT_CONNECT)
        errorCallback?.()
      }

      // 分片数量
      const partNums = Math.ceil(file.size / fragmentSize)
      // 分片任务列表
      const partTaskList: TaskFuntion<MultiUploadResponse>[] = []
      // 分片任务完成列表
      const eTagList: { PartNumber: number; ETag: string }[] = []
      // 存储每个分片的已上传字节数
      const progressMap: number[] = new Array(partNums).fill(0)
      // 更新总进度
      const calculateTotalProgress = () => {
        const totalUploaded = progressMap.reduce((sum, partProgress) => sum + partProgress, 0)
        const totalProgress = totalUploaded / file.size

        return totalProgress
      }
      // 创建分片队列
      for (let i = 1; i <= partNums; i++) {
        partTaskList.push(
          () =>
            new Promise((resolve, reject) => {
              config.client
                .uploadPart({
                  Bucket: bucketName,
                  Key: uploadFilePath,
                  PartNumber: i,
                  UploadId: uploadId,
                  SourceFile: file,
                  Offset: (i - 1) * fragmentSize,
                  PartSize: fragmentSize,
                  ProgressCallback: (upload: number, total: number) => {
                    progressMap[i - 1] = upload
                    uploadingCallback?.(calculateTotalProgress(), message)
                  },
                })
                .then((res: any) => {
                  if (res.CommonMsg.Status < 300) {
                    resolve({ etag: res.InterfaceResult.ETag, partNumberFromSever: i })
                  } else {
                    reject({ code: res.CommonMsg.Code, message: res.CommonMsg.Message, error: res })
                  }
                })
                .catch((err: any) => reject(err))
            }),
        )
      }
      // 并发队列执行
      taskQueueLimit<MultiUploadResponse>({
        requestList: partTaskList,
        successFn: (res) => {
          eTagList.push({ ETag: res.etag, PartNumber: res.partNumberFromSever })
          uploadingCallback(eTagList.length / partNums, message)
        },
        errorFn: (error) => {
          delayLogReport(
            "文件上传华为云失败-multipleWithHuaWei-单片上传失败",
            { message, error },
            LOG_TYPE.SHORT_CONNECT,
          )
        },
        callback: async () => {
          // 分片上传完成
          if (eTagList.length === partNums) {
            // 分片排序
            eTagList.sort((a, b) => a.PartNumber - b.PartNumber)

            try {
              const completeRes = await config.client.completeMultipartUpload({
                Bucket: bucketName,
                Key: uploadFilePath,
                UploadId: uploadId,
                Parts: eTagList,
              })

              // 合并完成
              if (completeRes.CommonMsg.Status < 300) {
                const pathUrl = getHuaWeiUploadUrl(uploadFilePath)
                uploadCompleteCallback({
                  ...message,
                  body: {
                    ...message?.body,
                    path: pathUrl,
                    progress: 1,
                    uploadStatus: FileUploadOrDownloadStatus.SUCCESS,
                  },
                } as FileMessageType)
              } else {
                delayLogReport(
                  "文件上传华为云失败-multipleWithHuaWei-合并失败",
                  { message, error: completeRes },
                  LOG_TYPE.SHORT_CONNECT,
                )
                errorCallback()
              }
            } catch (error) {
              delayLogReport(
                "文件上传华为云失败-multipleWithHuaWei-合并失败",
                { message, error },
                LOG_TYPE.SHORT_CONNECT,
              )
              errorCallback()
            }
          } else {
            delayLogReport(
              "文件上传华为云失败-multipleWithHuaWei-合并失败",
              { message, error: "单片上传失败" },
              LOG_TYPE.SHORT_CONNECT,
            )
            // 分片上传或合并失败
            errorCallback()
          }
        },
      })
    } catch (error) {
      delayLogReport("文件上传华为云失败-multipleWithHuaWei", { message, error }, LOG_TYPE.SHORT_CONNECT)
      errorCallback?.()
    }
  }

  const sendFileWithMultipleFragment = useCallback(
    async ({
      message = undefined,
      file,
      fileType,
      uploadingCallback,
      errorCallback,
      uploadCompleteCallback,
    }: MultipleUploadTypes) => {
      try {
        if (message) {
          messagesModule.dispatch(
            updateMessage({
              conversationId: message?.conversationId,
              id: message?.id,
              properties: { ...message },
            }),
          )
        }

        // 上传前更新一次STSToken
        await getSTSToken()

        // 如果为视频或图片，进行加密
        let uploadFile = file

        if (checkIsVideoType(file)) {
          uploadFile = await encryptFile(file)
        } else if (checkIsImageType(file)) {
          const isForceIdentifyFileType = forceIdentifyFileType(file)
          uploadFile = await encryptFile(file, { needThumbnail: !isForceIdentifyFileType })
        }

        const config = await getThirdPartyOssConfig()

        if (!config) {
          errorCallback?.()

          return
        }

        const fileName = generateUniqueFileName() + "." + fileType
        const params = {
          message,
          file: uploadFile,
          fileType,
          fileName,
          uploadingCallback,
          errorCallback,
          uploadCompleteCallback,
        }
        switch (config.type) {
          case OSS_CONFIG_TYPE.ALIYUN:
            multipleWithAliYun(config, params)
            break
          case OSS_CONFIG_TYPE.TENCENT:
            multipleWithTencentYun(config, params)
            break
          case OSS_CONFIG_TYPE.AWS:
            multipleWithAliYun(config, params)
            break
          case OSS_CONFIG_TYPE.MINIO:
            await multipleWithMinIo(params)
            break
          case OSS_CONFIG_TYPE.HUAWEI:
            multipleWithHuaWei(config, params)
            break
        }
      } catch (error) {
        // 文件上传失败上传日志
        delayLogReport("文件上传失败-sendFileWithMultipleFragment", { message, error }, LOG_TYPE.SHORT_CONNECT)
        errorCallback?.()
      }
    },
    [],
  )

  return { sendFileWithMultipleFragment }
}

async function createMessageCopy(
  file: File,
  isMediaFile: boolean | undefined,
  imgInfo?: ImageMessageObject,
  localPath?: string,
) {
  if (isMediaFile) {
    if (file.type.startsWith("image/")) {
      const { size, name } = file
      const imageData: ImageMessageObject = {
        type: "IMAGE",
        body: {
          path: "",
          iImg: (imgInfo?.body.iImg as string) || "",
          name,
          size,
          width: imgInfo?.body.width || 100,
          height: imgInfo?.body.height || 100,
          thumbnailPath: imgInfo?.body.thumbnailPath || "",
          localPath: localPath || "",
        },
      }

      return imageData
    } else {
      try {
        const videoInfo = await loadVideoInfo(file)
        const videoData: VideoMessageObject = {
          type: "VIDEO",
          body: { ...videoInfo.body, localPath: localPath || "" },
        }

        return videoData
      } catch (error) {
        return error
      }
    }
  } else {
    const fileData: FileMessageObject = {
      type: "FILE",
      body: {
        // 文件名
        name: file.name,
        size: file.size,
        localPath,
        localPathWithoutFileName: "",
        ext: "",
        // 当前进度
        progress: 0,
        uploadStatus: FileUploadOrDownloadStatus.PENDING,
        type: file.name.split(".").pop(),
      },
    }

    return fileData
  }
}
