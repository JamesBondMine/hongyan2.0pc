// 点击文件
import { useDebounceFn, useKeyPress } from "ahooks"
import { cloneDeep } from "lodash"
import { useCallback, useContext, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import NormalFileIcon from "~/App/Popup/SendFileConfirmationModal/NormalFileIcon"
import { ConfirmationModal, Spin } from "~/components"
import { FILE_TYPE } from "~/constant"
import { Conversation, FileMessageType, MessageSendFailedReason, SendFileType } from "~/entities"
import {
  useCurrentConversation,
  useCurrentSendFileType,
  useFlashToast,
  useGetGroupById,
  useSendFileMessage,
  useSendFileWithMultipleFragment,
  useUploadingCallback,
  useUpsertOneMessage,
} from "~/hooks"
import { CONVERSATION_TYPE, ImageMessageObject } from "~/proto"
import { ConversationContext } from "~/Provider/ConversationProvider"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import {
  messagesModule,
  popupModule,
  setSendFileConfirmationModal,
  setSendFileConfirmationModalConversationId,
  updateMessage,
  usePopupModel,
} from "~/StateManager"
import { Box, Grid, Image, Video } from "~/system"
import {
  checkIsImageType,
  checkIsVideoType,
  convertHEICtoPNG,
  displayNameForStore,
  forceIdentifyFileType,
  formatFilesize,
  getFileInfo,
  loadImageInfo,
  renameApkIpaFileIfNeeded,
} from "~/utils"
import { saveImageThumbnailToLocal, saveVideoThumbnailToLocal } from "~/utils/reUpload"
import { hasAudioDecodeError, transcodeAudio } from "~/utils/videoTranscode"
import { useWebSocket } from "~/websocket"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

/**
 * 发送文件模态确认对话框
 * @returns 发送文件模态确认对话框节点
 */
export const SendFileConfirmationModal = () => {
  const { t } = useTranslation()
  const upsertMessage = useUpsertOneMessage()
  const flashToast = useFlashToast()
  const currentSendFileType = useCurrentSendFileType()
  const { dispatchGroupConversationsLastTime, groupConversationsLastTimes } = useContext(ConversationContext)
  const [isLoading, setIsLoading] = useState(false)
  const isMediaType = useMemo(() => {
    return currentSendFileType === SendFileType.MEDIA
  }, [currentSendFileType])

  // 是否媒体加载失败
  const [isMediaLoadError, setIsMediaLoadError] = useState(false)

  // 转码相关状态
  const [isTranscoding, setIsTranscoding] = useState(false)
  const [transcodeProgress, setTranscodeProgress] = useState("")

  // 从角色中判断 是否允许上传文件
  const { roleConfig: upFile } = useCurrentRoleConfigById("upFile")
  const { roleConfig: upImageVideoFile } = useCurrentRoleConfigById("upImageVideoFile")

  const currentAccept = useMemo(() => {
    return isMediaType ? "image/*,video/*" : ""
  }, [isMediaType])

  const sendFileConfirmationModalConversationId = usePopupModel("sendFileConfirmationModalConversationId")
  const { sendFileWithMultipleFragment } = useSendFileWithMultipleFragment()
  const currentConversation = useCurrentConversation()
  const title = currentConversation?.name

  // 初始化文件输入 DOM
  const initializeInput = useCallback((fileInput: HTMLInputElement | null) => {
    if (!fileInput) {
      return
    }

    fileInput.click()
  }, [])

  // 取消设置发送文件模态确认对话框会话 ID
  const unsetSendFileConfirmationModalConversationId = useCallback(
    () => popupModule.dispatch(setSendFileConfirmationModalConversationId(undefined)),
    [],
  )

  // 当前选中的文件和文件的 Object URL
  const [file, setFile] = useState<File>()
  const fileUrl = useMemo(() => file && URL.createObjectURL(file), [file])

  // 打开文件选择系统对话框回调
  const onFileDialogOpen = useCallback(
    (e: React.MouseEvent<HTMLInputElement>) => {
      const { currentTarget } = e
      document.body.onfocus = () => {
        setTimeout(() => {
          currentTarget.value || unsetSendFileConfirmationModalConversationId()
          document.body.onfocus = null
        }, 1000)
      }
    },
    [unsetSendFileConfirmationModalConversationId],
  )

  /**
   * 处理视频转码
   */
  const handleTranscode = useCallback(async () => {
    if (!file) return

    try {
      setIsTranscoding(true)
      setTranscodeProgress("...")

      const transcodedFile = await transcodeAudio(file, (message) => {
        setTranscodeProgress(message)
      })

      setFile(transcodedFile)
      setIsMediaLoadError(false)
    } catch (error) {
      console.error("[转码失败]", error)
      setIsMediaLoadError(true)
    } finally {
      setIsTranscoding(false)
      setTranscodeProgress("")
    }
  }, [file, flashToast, t])

  /**
   * 处理视频加载错误
   */
  const handleVideoError = useCallback(
    async (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
      const video = e.currentTarget
      const error = video.error

      // 检查是否是解码错误（错误代码 3）或格式错误（错误代码 4）
      if (error && (error.code === 3 || error.code === 4)) {
        // 直接转码，不需要二次确认
        // 因为视频预览已经失败，说明确实有问题
        handleTranscode()
      } else {
        setIsMediaLoadError(true)
      }
    },
    [handleTranscode],
  )

  // 选中文件回调
  const onFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFile = e.target.files?.item(0)

    if (!newFile) return

    try {
      const result = await convertHEICtoPNG(newFile)

      // 不允许上传空文件
      if (result.size === 0) {
        flashToast(t("请选择大于0KB的文件"))
        onCancel()

        return
      }

      const isMediaUploadFile =
        (result.type.startsWith("image/") && !forceIdentifyFileType(newFile)) || checkIsVideoType(result)

      // 限制为图片、视频
      if (isMediaType && !isMediaUploadFile) {
        flashToast(t("请选择图片/视频"))
        onCancel()

        return
      }

      // 限制为文件，除了图片/视频之外的所有文件
      // if (!isMediaType && isMediaUploadFile) {
      //   flashToast(t("请选择文件"))
      //   onCancel()

      //   return
      // }

      const curFile = result && result.size / 1024 / 1024
      // 系统设置的最大上传值 单位M
      const maxFileSize = !isMediaType ? Number(upFile.configData) : Number(upImageVideoFile.configData)

      if (curFile > maxFileSize) {
        flashToast(t("无法发送超过1G的文件", { fileSize: maxFileSize }))
        onCancel()

        return
      }

      popupModule.dispatch(setSendFileConfirmationModal(result))
      setFile(result)
    } catch (error) {
      flashToast(t("上传失败"))
      onCancel()
    }
  }

  // 确认发送回调
  const sendFileMessage = useSendFileMessage()
  const { enqueueSendFileMessage } = useWebSocket()
  const uploadingCallback = useUploadingCallback()
  const group = useGetGroupById(currentConversation?.targetId)
  const isMember = group?.currentUserRole === "MEMBER"

  const onConfirm = useCallback(async () => {
    if (!file || !currentConversation) {
      return
    }

    if (isMediaLoadError) {
      setFile(undefined)
      unsetSendFileConfirmationModalConversationId()

      if (checkIsImageType(file)) {
        flashToast(t("暂不支持此类型图片发送"))
      } else if (checkIsVideoType(file)) {
        flashToast(t("暂不支持此类型视频发送"))
      }

      return
    }

    if (isLoading) {
      flashToast(t("正在发送"))

      return
    }

    if (isMember && currentConversation?.type === CONVERSATION_TYPE.GROUP) {
      const preTime = groupConversationsLastTimes[currentConversation.id]

      if (preTime && preTime + Storage.get("groupMessageInterval") > new Date().getTime()) {
        setFile(undefined)
        unsetSendFileConfirmationModalConversationId()
        flashToast(t("发送间隔提示"))

        return
      } else {
        dispatchGroupConversationsLastTime({ id: currentConversation.id, time: new Date().getTime() })
      }
    }

    setIsLoading(true)

    // let newFile = file
    // 文件后缀
    // const fileSuffix = newFile.name.split(".").pop()

    // 如果为图片，先加密
    // if (file.type.startsWith("image/")) {
    //   newFile = await imageEncipher(file, !forceIdentifyFileType(fileSuffix))
    // }

    // 文件本地路径
    const fileLocalPath = (file as any).path
    // 单位 MB
    const curFileSize = file.size / 1024 / 1024

    if (isMediaType) {
      if (file.type.startsWith("image/")) {
        const imgData = await loadImageInfo(file)

        if (imgData.body.size > 30 * 1024 * 1024 || imgData.body.width > 25000 || imgData.body.height > 25000) {
          await fileSendFun(currentConversation, file, undefined, fileLocalPath)
        } else {
          await imgVidepSendFun(currentConversation, file, imgData, fileLocalPath)
        }
      } else {
        if (curFileSize > 200) {
          await fileSendFun(currentConversation, file, undefined, fileLocalPath)
        } else {
          await imgVidepSendFun(currentConversation, file, undefined, fileLocalPath)
        }
      }
    } else {
      await fileSendFun(currentConversation, file, undefined, fileLocalPath)
    }

    setFile(undefined)
    unsetSendFileConfirmationModalConversationId()
  }, [
    file,
    currentConversation,
    isMediaType,
    unsetSendFileConfirmationModalConversationId,
    sendFileMessage,
    upsertMessage,
    sendFileWithMultipleFragment,
    uploadingCallback,
    enqueueSendFileMessage,
    groupConversationsLastTimes,
  ])

  const { run } = useDebounceFn(onConfirm, {
    wait: 500,
  })

  useKeyPress("ENTER", run)

  // 取消发送回调
  const onCancel = useCallback(() => {
    setFile(undefined)
    popupModule.dispatch(setSendFileConfirmationModal(undefined))

    unsetSendFileConfirmationModalConversationId()
  }, [unsetSendFileConfirmationModalConversationId])

  // 未选中文件时渲染文件输入 DOM
  if (sendFileConfirmationModalConversationId && !file) {
    return (
      <input
        ref={initializeInput}
        type="file"
        multiple={false}
        accept={currentAccept}
        style={{ display: "none" }}
        onClick={onFileDialogOpen}
        onChange={onFileSelect}
      />
    )
  }

  // 确保会话有效
  if (!currentConversation || !file) {
    return null
  }

  // 获取文件名、文件类型和大小
  const { name, type: contentType, size } = file
  const type = contentType.split("/", 1)[0]

  const fileType = name.split(".").pop() || FILE_TYPE.OTHER

  async function imgVidepSendFun(
    conversation: Conversation,
    file: File,
    imgInfo?: ImageMessageObject,
    localPath?: string,
  ) {
    await sendFileMessage({
      conversationType: conversation.type,
      targetId: conversation.targetId,
      file,
      isMediaFile: true,
      enqueue: true,
      imgInfo,
      localPath,
    })
    setIsLoading(false)
  }

  async function fileSendFun(conversation: Conversation, file: File, imgInfo?: ImageMessageObject, localPath?: string) {
    const newFile = renameApkIpaFileIfNeeded(file)

    const { fileType: newFileType } = getFileInfo(file)

    const message = await sendFileMessage({
      conversationType: conversation.type,
      targetId: conversation.targetId,
      file: newFile,
      fileType: newFileType,
      imgInfo,
      localPath,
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
          thumbNailLocalPath = await saveVideoThumbnailToLocal(file)
        } else if (message?.type === "IMAGE") {
          // 图片修改预览图为本地图片地址
          thumbNailLocalPath = await saveImageThumbnailToLocal(file)
        }

        // 发送失败，消息置为失败
        const updatedMessage = {
          ...message,
          body: {
            ...message?.body,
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
        setIsLoading(false)
      },
      uploadCompleteCallback: (message) => {
        // 分片完成后 去掉路径中?以及之后的参数
        if (message) {
          const path = message.body.path
          const nuisanceParam = path ? path.indexOf("?") : -1
          const newMessage = cloneDeep(message)

          if (path && nuisanceParam !== -1) {
            newMessage.body.path = path.slice(0, nuisanceParam)
          }

          enqueueSendFileMessage(newMessage as FileMessageType, file)
          upsertMessage(newMessage as FileMessageType)
          setIsLoading(false)
        }
      },
    })
  }

  return (
    <ConfirmationModal
      title={t("发送文件确认对话框标题", { title })}
      titleContainerProps={{ mb: 20 }}
      buttonsContainerProps={{ mt: 20 }}
      width={500}
      maxWidth="90%"
      p={20}
      onConfirm={run}
      onCancel={onCancel}
    >
      <Grid container flexDirection="column" flexWrap="nowrap" gap={10}>
        {isMediaType && (
          <Grid
            container
            flexWrap="nowrap"
            alignItems="center"
            justifyContent="center"
            bgcolor="secondary.main"
            width="100%"
            height={180}
          >
            {type === "image" && (
              <Image
                src={fileUrl}
                sx={{ maxWidth: "100%", maxHeight: "100%" }}
                onError={() => setIsMediaLoadError(true)}
              />
            )}
            {type === "video" && (
              <Box sx={{ position: "relative", width: "100%", height: "100%" }}>
                <Video
                  controls={true}
                  autoPlay={false}
                  src={fileUrl}
                  sx={{ maxWidth: "100%", maxHeight: "100%" }}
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
          {!isMediaType && <NormalFileIcon fileType={fileType} />}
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
    </ConfirmationModal>
  )
}
