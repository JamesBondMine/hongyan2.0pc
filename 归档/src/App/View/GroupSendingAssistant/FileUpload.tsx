import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Progress } from "~/App/View/ChatViewContent/Progress"
import { FileReview } from "~/App/View/GroupSendingAssistant/FileReview"
import { GroupSendingContext } from "~/App/View/GroupSendingAssistant/GroupSendingAssistant"
import { GroupSendingContextType } from "~/App/View/GroupSendingAssistant/type"
import { Button } from "~/components"
import { ReactComponent as AddIcon } from "~/components/assets/icon-add.svg"
import { FILE_TYPE, MEDIA_TYPE, UPLOAD_SQUARE_WIDTH } from "~/constant"
import { useFlashToast, useSendFileWithMultipleFragment, useStopPropagation } from "~/hooks"
import { FileMessageObject, ImageMessageObject, VideoMessageObject } from "~/proto"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { Grid } from "~/system"
import { useTheme } from "~/theme"
import {
  checkIsVideoType,
  convertHEICtoPNG,
  loadFileInfo,
  loadImageInfo,
  loadVideoInfo,
  renameApkIpaFileIfNeeded,
  uploadMediaFile,
} from "~/utils"
import { hasAudioDecodeError, transcodeAudio } from "~/utils/videoTranscode"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

export type FileUploadType = {
  name: string
  type: MEDIA_TYPE | string
  progress: number
  url: string
  thumbnailPath: string
  status: FileUploadOrDownloadStatus
  width: number
  height: number
  size: number
  duration: number
}
type FileUploadProps = {
  completeCallback?: (params: FileUploadType & { length?: number }) => void
  acceptType: string
}
/**
 * 文件上传
 * @constructor
 */
export const FileUpload: React.FC<FileUploadProps> = ({ completeCallback, acceptType }) => {
  // 当前选中的文件和文件的 Object URL
  const [file, setFile] = useState<File>()
  const flashToast = useFlashToast()
  const { t } = useTranslation()
  const { theme } = useTheme()
  const { visibleOfGroupSendingSidebar } = useContext(GroupSendingContext) as GroupSendingContextType
  const { roleConfig: upFile } = useCurrentRoleConfigById("upFile")
  const { roleConfig: upImageVideoFile } = useCurrentRoleConfigById("upImageVideoFile")
  useEffect(() => {
    !visibleOfGroupSendingSidebar && setFile(undefined)
  }, [visibleOfGroupSendingSidebar])

  const initFileObj = {
    name: "",
    type: MEDIA_TYPE.IMAGE,
    progress: 0,
    size: 0,
    width: 0,
    height: 0,
    url: "",
    thumbnailPath: "",
    duration: 0,
    status: FileUploadOrDownloadStatus.NOT_START,
  }
  const [fileUploadObj, setFileUploadObj] = useState<FileUploadType>(initFileObj)
  const updateFileUploadObj = (tempObj: Partial<FileUploadType>) => {
    setFileUploadObj({
      ...fileUploadObj,
      ...tempObj,
    })
  }
  const { sendFileWithMultipleFragment } = useSendFileWithMultipleFragment()
  // 初始化文件输入 DOM
  const initializeInput = useRef<HTMLInputElement>(null)

  // 打开文件选择系统对话框回调
  const onFileDialogOpen = useStopPropagation(() => {
    if (isPending) return

    if (initializeInput.current) initializeInput.current.value = ""

    setFile(undefined)
    setFileUploadObj(initFileObj)
    initializeInput?.current?.click()
  })

  // 选中文件回调
  const onFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFile = e.target.files?.item(0)

    if (!newFile) return

    const outputFile = await convertHEICtoPNG(newFile)

    // 不允许上传空文件
    if (outputFile.size === 0) {
      return flashToast(t("请选择大于0KB的文件"))
    }

    // 根据传过来的acceptType限制文件类型
    const isMediaUploadFile = outputFile.type.startsWith("image/") || checkIsVideoType(outputFile)

    // 限制为图片、视频
    if (acceptType === "image/*,video/*") {
      if (!isMediaUploadFile) {
        return flashToast(t("请选择图片/视频"))
      }
    }

    // 限制为文件，除了图片/视频之外的所有文件
    if (acceptType === "file") {
      if (isMediaUploadFile) {
        return flashToast(t("请选择文件"))
      }
    }

    const curFile = outputFile && outputFile.size / 1024 / 1024
    // 系统设置的最大上传值 单位M
    const maxFileSize = acceptType === "file" ? Number(upFile.configData) : Number(upImageVideoFile.configData)

    if (curFile > maxFileSize) return flashToast(t("无法发送超过1G的文件", { fileSize: maxFileSize }))

    // const adjusted = renameApkIpaIfNeeded(outputFile)
    const adjusted = renameApkIpaFileIfNeeded(outputFile)

    setFile(adjusted)

    onConfirm(adjusted)
  }
  const isPending = useMemo(() => fileUploadObj.status === FileUploadOrDownloadStatus.PENDING, [fileUploadObj.status])

  const generateMediaInfo = async (type: MEDIA_TYPE | string, file: File) => {
    let tempInfo: Partial<ImageMessageObject | FileMessageObject | VideoMessageObject> = {}
    let currentFile = file

    try {
      switch (type) {
        case MEDIA_TYPE.IMAGE:
          tempInfo = await loadImageInfo(file)
          break
        case MEDIA_TYPE.VIDEO:
          try {
            tempInfo = await loadVideoInfo(file)
            type = file.size / 1024 / 1024 > 200 ? "other" : type
          } catch (error: any) {
            // 视频加载失败，检查是否需要转码
            if (error?.type === "error") {
              const needsTranscode = await hasAudioDecodeError(file)

              if (needsTranscode) {
                // 需要转码，提示用户

                try {
                  // 执行转码
                  const transcodedFile = await transcodeAudio(file)

                  // 更新文件引用
                  currentFile = transcodedFile
                  setFile(transcodedFile)

                  // ✅ 尝试加载转码后的视频信息,失败时使用默认值
                  try {
                    tempInfo = await loadVideoInfo(transcodedFile)
                  } catch (loadError) {
                    console.warn("[视频信息加载失败] 使用默认值:", loadError)

                    // 使用默认值,确保流程不中断
                    tempInfo = {
                      type: "VIDEO",
                      body: {
                        name: transcodedFile.name,
                        path: "",
                        thumbnailPath: "",
                        cImg: "",
                        duration: 0,
                        length: 0,
                        width: 0,
                        height: 0,
                      },
                    }
                  }

                  type = transcodedFile.size / 1024 / 1024 > 200 ? "other" : type
                } catch (transcodeError) {
                  console.error("[转码失败]", transcodeError)

                  return
                }
              } else {
                // 不需要转码，直接提示不支持
                flashToast(error.message)

                return
              }
            } else {
              throw error
            }
          }
          break
        default:
          tempInfo = await loadFileInfo(file)

          return {
            name: file.name,
            size: file.size,
            type: tempInfo?.body?.ext,
          }
      }

      return {
        name: currentFile.name,
        thumbnailPath: tempInfo?.body?.thumbnailPath,
        width: tempInfo?.body?.width,
        height: tempInfo?.body?.height,
        size: currentFile.size,
        length: tempInfo?.body?.duration,
        type,
      }
    } catch (error: any) {
      // 其他错误
      if (error?.type === "error") {
        flashToast(error.message)

        return
      }

      return
    }
  }

  const uploadWithoutMultipleFragment = async (file: File, params: Partial<FileUploadType>) => {
    // const { CHAT_IMAGE } = generateFileName()
    // const res = await uploadMediaFile(file, `${CHAT_IMAGE}/${file.name}`)
    const res = await uploadMediaFile({ file })

    // 上传失败
    if (!res) {
      updateFileUploadObj({
        ...params,
        status: FileUploadOrDownloadStatus.FAILURE,
      })
      setFile(undefined)
      flashToast(t("上传失败，请重新上传"))

      return
    }

    const { path, size, thumbnailUri } = res
    const obj = {
      ...params,
      thumbnailPath: thumbnailUri,
      size,
      status: FileUploadOrDownloadStatus.SUCCESS,
      url: path,
    } as FileUploadType
    updateFileUploadObj(obj)
    completeCallback?.(obj)
  }

  const onConfirm = useCallback(
    async (file: File) => {
      if (!file) return

      const fileType = file?.name.split(".").pop() || FILE_TYPE.OTHER
      const type = file?.type?.split("/", 1)[0]
      const tempObj = await generateMediaInfo(type, file)

      if (!tempObj) {
        setFile(undefined)
        setFileUploadObj(initFileObj)

        return
      }

      updateFileUploadObj({ ...tempObj, status: FileUploadOrDownloadStatus.PENDING, progress: 0 })

      if (type === MEDIA_TYPE.IMAGE) {
        // const newFileImg = await imageEncipher(file)
        await uploadWithoutMultipleFragment(file, tempObj)
      } else {
        await sendFileWithMultipleFragment({
          message: undefined,
          file,
          fileType,
          uploadingCallback: (progress) => {
            updateFileUploadObj({ ...tempObj, status: FileUploadOrDownloadStatus.PENDING, progress })
          },
          errorCallback: () => {
            updateFileUploadObj({ ...tempObj, status: FileUploadOrDownloadStatus.FAILURE })
            setFile(undefined)
            flashToast(t("上传失败，请重新上传"))
          },
          uploadCompleteCallback: (message) => {
            const obj = {
              ...tempObj,
              status: FileUploadOrDownloadStatus.SUCCESS,
              url: message?.body?.path || "",
            } as unknown as FileUploadType
            updateFileUploadObj(obj)
            completeCallback?.(obj)
          },
        })
      }
    },
    [file, sendFileWithMultipleFragment],
  )

  return (
    <Grid mt={10}>
      <Grid width={68} minHeight={UPLOAD_SQUARE_WIDTH} borderRadius={4} mt={8} mb={20}>
        <input
          ref={initializeInput}
          type="file"
          multiple={false}
          accept={acceptType === "file" ? "" : acceptType}
          style={{ display: "none" }}
          onChange={onFileSelect}
        />
        {!file ? (
          <Grid
            justifyContent={"center"}
            container
            alignItems={"center"}
            sx={{ cursor: "pointer" }}
            width={UPLOAD_SQUARE_WIDTH}
            height={UPLOAD_SQUARE_WIDTH}
            onClick={onFileDialogOpen}
            bgcolor={"#F5F5F5"}
            border={1}
            borderRadius={4}
            borderColor={"groupSending.border"}
          >
            <AddIcon />
          </Grid>
        ) : (
          <Grid
            justifyContent={"center"}
            container
            alignItems={"center"}
            width={UPLOAD_SQUARE_WIDTH}
            sx={{ cursor: "pointer" }}
            minHeight={UPLOAD_SQUARE_WIDTH}
            borderRadius={4}
          >
            <Grid position={"relative"}>
              {isPending ? (
                <Progress
                  width={"100%"}
                  height={"100%"}
                  progress={Number(((fileUploadObj.progress || 0) * 100).toFixed(0))}
                />
              ) : null}
              {<FileReview fileObject={fileUploadObj} />}
            </Grid>
            <Button
              onClick={onFileDialogOpen}
              sx={{
                // @ts-ignore
                fontSize: theme?.typography?.smaller?.fontSize,
                color: theme.palette.groupSending.reupload.color,
                backgroundColor: theme.palette.groupSending.reupload.bgcolor,
                borderRadius: 22,
                marginTop: 10,
                padding: 0,
              }}
            >
              {t("重新上传")}
            </Button>
          </Grid>
        )}
      </Grid>
    </Grid>
  )
}
