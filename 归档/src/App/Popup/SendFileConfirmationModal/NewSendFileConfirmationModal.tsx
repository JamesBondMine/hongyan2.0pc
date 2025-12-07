import { useKeyPress } from "ahooks"
import { cloneDeep } from "lodash"
import { useCallback, useContext, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import NormalFileIcon from "~/App/Popup/SendFileConfirmationModal/NormalFileIcon"
import { ConfirmationModal, Spin } from "~/components"
import { FileMessageType, MessageSendFailedReason } from "~/entities"
import {
  useCurrentConversation,
  useFlashToast,
  useGetGroupById,
  useSendFileMessage,
  useSendFileWithMultipleFragment,
  useUploadingCallback,
  useUpsertOneMessage,
} from "~/hooks"
import { CONVERSATION_TYPE, ImageMessageObject } from "~/proto"
import { ConversationContext } from "~/Provider"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import {
  messagesModule,
  popupModule,
  setNewSendFileConfirmationModal,
  updateMessage,
  usePopupModel,
} from "~/StateManager"
import { Box, Grid, Image, Video } from "~/system"
import {
  checkIsImageType,
  checkIsVideoType,
  forceIdentifyFileType,
  formatFilesize,
  getFileInfo,
  isImageOrVideo,
  loadImageInfo,
  renameApkIpaFileIfNeeded,
} from "~/utils"
import { saveFileToLocalPath, saveImageThumbnailToLocal, saveVideoThumbnailToLocal } from "~/utils/reUpload"
import { hasAudioDecodeError, loadFFmpeg, transcodeAudio } from "~/utils/videoTranscode"
import { useWebSocket } from "~/websocket"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

/**
 * 是否为开发环境
 */
const isDev = import.meta.env.DEV

/**
 * 组件：NewSendFileConfirmationModal
 *
 * 发送文件确认对话框
 */
export const NewSendFileConfirmationModal = () => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const currentConversation = useCurrentConversation()
  // 是否媒体加载失败
  const [isMediaLoadError, setIsMediaLoadError] = useState(false)
  // 确认按钮状态，防止多次点击
  const [isEnableSend, setIsEnableSend] = useState(true)
  // 转码相关状态
  const [isTranscoding, setIsTranscoding] = useState(false)
  const [transcodeProgress, setTranscodeProgress] = useState("")
  const originalFile = usePopupModel("newSendFileConfirmationModal")
  const [currentFile, setCurrentFile] = useState<File | undefined>(undefined)
  const [fileUrl, setFileUrl] = useState<string | null>(null)

  // 当原始文件改变时,更新当前文件
  useEffect(() => {
    setCurrentFile(originalFile)
  }, [originalFile])

  // 创建和清理 Blob URL
  useEffect(() => {
    if (currentFile) {
      const url = URL.createObjectURL(currentFile)

      setFileUrl(url)

      // 清理函数：组件卸载或 currentFile 改变时释放 Blob URL
      return () => {
        URL.revokeObjectURL(url)
        setFileUrl(null)
      }
    } else {
      setFileUrl(null)
    }
  }, [currentFile])

  // 方案 A+: 预加载 FFmpeg (对话框打开时)
  useEffect(() => {
    // 只在视频文件时预加载
    if (currentFile && checkIsVideoType(currentFile)) {
      if (isDev) console.log("[预加载] 检测到视频文件,开始预加载 FFmpeg")

      // 异步预加载,不阻塞 UI (参考 fileCache.ts 的 preloadCacheFile 模式)
      loadFFmpeg().catch((error) => {
        // 预加载失败不影响正常流程,转码时会重新加载
        if (isDev) console.warn("[预加载] FFmpeg 预加载失败:", error)
      })
    }
  }, [currentFile])

  const title = currentConversation?.name
  const { dispatchGroupConversationsLastTime, groupConversationsLastTimes } = useContext(ConversationContext)

  /**
   * 取消发送回调
   */
  const onCancel = useCallback(() => {
    popupModule.dispatch(setNewSendFileConfirmationModal(undefined))
    setIsEnableSend(true)
  }, [])

  /**
   * 处理视频元数据加载成功
   */
  const handleVideoLoadedMetadata = useCallback((e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
    const video = e.currentTarget

    if (isDev) {
      console.log("[视频预览] 视频元数据加载成功:", {
        duration: video.duration,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        readyState: video.readyState,
      })
    }

    // 元数据加载成功，清除错误状态
    setIsMediaLoadError(false)
  }, [])

  /**
   * 处理视频转码
   */
  const handleTranscode = useCallback(async () => {
    if (isDev) console.log("[handleTranscode] 开始转码")

    if (!currentFile) {
      if (isDev) console.log("[handleTranscode] 没有文件，退出")

      return
    }

    setIsTranscoding(true)
    setTranscodeProgress("")

    if (isDev) console.log("[handleTranscode] 设置 isTranscoding = true")

    try {
      if (isDev) console.log("[handleTranscode] 调用 transcodeAudio")

      const transcodedFile = await transcodeAudio(currentFile, (message) => {
        if (isDev) console.log("[handleTranscode] 进度:", message)

        setTranscodeProgress(message)
      })

      if (isDev) console.log("[handleTranscode] 转码成功，文件大小:", transcodedFile.size)

      // 使用转码后的文件替换当前文件
      setCurrentFile(transcodedFile)
      setIsMediaLoadError(false)

      // 不显示成功提示，悄悄完成
      if (isDev) console.log("[handleTranscode] 转码成功，预览已更新")
    } catch (error) {
      console.error("[handleTranscode] 转码失败:视频转码失败，请重试", error)
      setIsMediaLoadError(true)
    } finally {
      if (isDev) console.log("[handleTranscode] 转码结束")

      setIsTranscoding(false)
      setTranscodeProgress("")
    }
  }, [currentFile, flashToast, t])

  /**
   * 处理视频加载错误
   */
  const handleVideoError = useCallback(
    async (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
      const video = e.currentTarget
      const error = video.error

      if (isDev) {
        console.log("[视频预览] 视频加载失败:", {
          code: error?.code,
          message: error?.message,
          readyState: video.readyState,
          networkState: video.networkState,
        })
      }

      // 只对解码错误（错误代码 3）进行转码
      // 错误代码 4 可能是浏览器限制、网络问题等，不应该转码
      if (error && error.code === 3) {
        if (isDev) console.log("[视频预览] 检测到解码错误，开始转码")

        handleTranscode()
      } else {
        if (isDev) console.log("[视频预览] 非解码错误，显示错误提示")

        setIsMediaLoadError(true)
      }
    },
    [handleTranscode],
  )

  /**
   * 确认发送回调
   */
  const upsertMessage = useUpsertOneMessage()
  const { sendFileWithMultipleFragment } = useSendFileWithMultipleFragment()
  const sendFileMessage = useSendFileMessage()
  const { enqueueSendFileMessage } = useWebSocket()
  const uploadingCallback = useUploadingCallback()

  // const lastMessageAndCheckInterval = useLastMessageAndCheckInterval()
  const group = useGetGroupById(currentConversation?.targetId)
  const isMember = group?.currentUserRole === "MEMBER"

  // 从角色中判断 是否允许上传文件
  const { roleConfig: upFile } = useCurrentRoleConfigById("upFile")
  const { roleConfig: upImageVideoFile } = useCurrentRoleConfigById("upImageVideoFile")

  const onConfirm = async () => {
    if (!currentFile || !currentConversation) return

    if (isDev) {
      console.log("[onConfirm] 开始确认:", {
        isTranscoding,
        isVideoType: checkIsVideoType(currentFile),
      })
    }

    // 如果正在转码，静默等待（不提示用户）
    if (isTranscoding) {
      // 不显示提示，用户无感知
      return
    }

    if (isMediaLoadError) {
      onCancel()

      if (checkIsImageType(currentFile)) {
        flashToast(t("暂不支持此类型图片发送"))
      } else if (checkIsVideoType(currentFile)) {
        flashToast(t("暂不支持此类型视频发送"))
      }

      return
    }

    // 重复点击显示发送中
    if (!isEnableSend) {
      flashToast(t("正在发送"))

      return
    }

    // 发送时间间隔判断
    if (isMember && currentConversation.type === CONVERSATION_TYPE.GROUP) {
      const preTime = groupConversationsLastTimes[currentConversation.id]

      if (preTime && preTime + Storage.get("groupMessageInterval") > new Date().getTime()) {
        flashToast(t("发送间隔提示"))
        onCancel()

        return
      } else {
        dispatchGroupConversationsLastTime({ id: currentConversation.id, time: new Date().getTime() })
      }
    }

    // 权限逻辑：首先判断文件类型，再判断是否有相应的权限，判断是否超出传输文件大小
    const isMedia = currentFile.type.startsWith("image/") || checkIsVideoType(currentFile)
    // 单位 MB
    const curFileSize = currentFile.size / 1024 / 1024

    const handleAccessFile = (access: boolean, maxSize: number) => {
      if (!access) {
        flashToast(t("暂无权限"))
        onCancel()

        return false
      }

      if (curFileSize > maxSize) {
        flashToast(t("无法发送超过1G的文件", { fileSize: maxSize }))
        onCancel()

        return false
      }

      return true
    }

    if (isMedia) {
      const bool = handleAccessFile(upImageVideoFile?.configValue, Number(upImageVideoFile.configData))

      if (!bool) return
    } else {
      const bool = handleAccessFile(upFile?.configValue, Number(upFile.configData))

      if (!bool) return
    }

    // 不允许上传空文件
    if (currentFile.size === 0) {
      flashToast(t("请选择大于0KB的文件"))
      onCancel()

      return
    }

    // 已点击确认
    setIsEnableSend(false)

    const { fileType, fileExtension } = getFileInfo(currentFile)
    let newFileExtension = fileExtension
    const isForceIdentifyFileType = forceIdentifyFileType(currentFile)
    let imgInfo: ImageMessageObject | undefined = undefined

    // 图片文件不论大小直接加密，非图片文件不加密
    if (checkIsImageType(currentFile)) {
      // 加密图片文件
      // newFile = await imageEncipher(currentFile, !isForceIdentifyFileType)
      // 获取图片宽高等信息
      imgInfo = await loadImageInfo(currentFile)

      // 图片类型体积过大执行分片上传
      if (fileType === "heic" || isForceIdentifyFileType) {
        newFileExtension = ""
      } else {
        newFileExtension = await isImgToFile(currentFile, fileExtension)
      }
    }

    // 如果为视频 200M 以上以文件方式上传
    if (checkIsVideoType(currentFile) && curFileSize > 200) {
      newFileExtension = ""
    }

    if (isImageOrVideo(newFileExtension) && !isForceIdentifyFileType) {
      await sendFileMessage({
        conversationType: currentConversation.type,
        targetId: currentConversation.targetId,
        file: currentFile,
        isMediaFile: true,
        enqueue: true,
        imgInfo,
      })
    } else {
      const newFile = renameApkIpaFileIfNeeded(currentFile)
      const { fileType: newFileType } = getFileInfo(newFile)

      const message = await sendFileMessage({
        conversationType: currentConversation.type,
        targetId: currentConversation.targetId,
        file: newFile,
        fileType: newFileType,
      })

      message && upsertMessage(message)

      await sendFileWithMultipleFragment({
        message: message as FileMessageType,
        file: newFile,
        fileType: newFileType,
        uploadingCallback,
        errorCallback: async () => {
          let thumbNailLocalPath = ""

          // 如果为视频消息，首帧存入本地
          if (message?.type === "VIDEO") {
            // 生成视频首帧图片，并存入本地
            thumbNailLocalPath = await saveVideoThumbnailToLocal(currentFile)
          } else if (message?.type === "IMAGE") {
            thumbNailLocalPath = await saveImageThumbnailToLocal(currentFile)
          }

          // 上传失败，调用存入本地
          saveFileToLocalPath(currentFile).then((localPath) => {
            const updatedMessage = {
              ...message,
              body: {
                ...message?.body,
                localPath,
                uploadStatus: FileUploadOrDownloadStatus.FAILURE,
                thumbnailPath: thumbNailLocalPath,
              },
              messageFailed: MessageSendFailedReason.NetWorkFailure,
            } as unknown as FileMessageType
            upsertMessage(updatedMessage)
            messagesModule.dispatch(
              updateMessage({
                conversationId: updatedMessage.conversationId,
                id: updatedMessage.id,
                properties: { ...updatedMessage },
              }),
            )
          })
        },
        uploadCompleteCallback: (message) => {
          // 分片完成后 去掉路径中?以及之后的参数
          const path = message?.body.path || ""

          if (path) {
            const nuisanceParam = path ? path.indexOf("?") : -1
            const newMessage = cloneDeep(message)

            if (newMessage && nuisanceParam !== -1) {
              newMessage.body.path = path.slice(0, nuisanceParam)
            }
          }

          enqueueSendFileMessage(message as FileMessageType, currentFile)
          upsertMessage(message as FileMessageType)
        },
      })
    }

    onCancel()
    // 允许下次点击确认
    setIsEnableSend(true)
  }

  useKeyPress("ENTER", onConfirm)

  if (!currentFile) {
    return null
  }

  const { name, size, fileType, fileExtension } = getFileInfo(currentFile)

  async function isImgToFile(file: File, fileExtension: string): Promise<string> {
    const { body } = await loadImageInfo(file)

    if (body.size > 30 * 1024 * 1024 || body.width > 25000 || body.height > 25000) {
      return ""
    }

    return fileExtension
  }

  return (
    <ConfirmationModal
      title={t("发送文件确认对话框标题", { title })}
      titleContainerProps={{ mb: 20 }}
      buttonsContainerProps={{ mt: 20 }}
      width={500}
      maxWidth="90%"
      p={20}
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      <Grid container flexDirection="column" flexWrap="nowrap" gap={10}>
        <Grid container flexDirection="column" flexWrap="nowrap" gap={10}>
          {isImageOrVideo(fileExtension) && !forceIdentifyFileType(currentFile) && (
            <Grid
              container
              flexWrap="nowrap"
              alignItems="center"
              justifyContent="center"
              bgcolor="secondary.main"
              width="100%"
              height={180}
            >
              {fileExtension === "image" && fileUrl && (
                <Image
                  src={fileUrl}
                  sx={{ maxWidth: "100%", maxHeight: "100%" }}
                  onError={() => setIsMediaLoadError(true)}
                />
              )}
              {fileExtension === "video" && fileUrl && (
                <Box sx={{ position: "relative", width: "100%", height: "100%" }}>
                  <Video
                    controls={true}
                    autoPlay={false}
                    muted={true}
                    preload="metadata"
                    src={fileUrl}
                    sx={{ maxWidth: "100%", maxHeight: "100%" }}
                    onLoadedMetadata={handleVideoLoadedMetadata}
                    onError={handleVideoError}
                  />
                  {isTranscoding && (
                    <Box
                      sx={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        bgcolor: "rgba(0, 0, 0, 0.5)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        zIndex: 1000,
                      }}
                    >
                      <Spin loading={true} tip={transcodeProgress || "..."} />
                    </Box>
                  )}
                </Box>
              )}
            </Grid>
          )}

          <Grid container gap={16}>
            {(!isImageOrVideo(fileExtension) || forceIdentifyFileType(currentFile)) && (
              <NormalFileIcon fileType={fileType} />
            )}
            <Grid
              container
              flexDirection="column"
              typography="confirmationModalContent"
              color="common.foreground"
              gap={2}
            >
              {/* {displayNameForStore(name)} */}
              {name}
              <Grid typography="confirmationModalContentSecondary" color="text.foreground">
                {formatFilesize(size)}
              </Grid>
            </Grid>
          </Grid>
        </Grid>
      </Grid>
    </ConfirmationModal>
  )
}
