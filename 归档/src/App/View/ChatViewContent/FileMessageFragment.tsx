import React, { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import NormalFileIcon from "~/App/Popup/SendFileConfirmationModal/NormalFileIcon"
import { Progress } from "~/App/View/ChatViewContent/Progress"
import { FileMessageType, MessageDirectionType } from "~/entities"
import { useFlashToast, useMultipleSelectVisible } from "~/hooks"
import { useFileNames } from "~/hooks/useFileNames"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { usePopupModel } from "~/StateManager"
import { Box, Grid } from "~/system"
import { displayApkIpaName, displayNameForStore, formatFilesize } from "~/utils"
import { downloadFile } from "~/utils/downloadFile"
import { OnContextMenuType } from "~/utils/types"

type FileMessageFragmentProps = {
  message: FileMessageType
  onContextMenu: OnContextMenuType
  direction: MessageDirectionType
}
/**
 * 文件消息最小单元
 * @constructor
 */
export const FileMessageFragment: React.FC<FileMessageFragmentProps> = ({ message, onContextMenu, direction }) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const multipleSelectVisible = useMultipleSelectVisible()

  const isPending = useMemo(() => {
    return (
      message.body?.uploadStatus === FileUploadOrDownloadStatus.PENDING ||
      message.body?.downloadStatus === FileUploadOrDownloadStatus.PENDING ||
      message.messageFailed === "SENDING"
    )
  }, [message])

  const file = usePopupModel("newSendFileConfirmationModal")
  const rawFile = usePopupModel("sendFileConfirmationModal")

  const { originalName, newName } = useFileNames(file ?? rawFile, message?.body?.name)

  const handleClick = () => {
    console.log("========【FileMessageFragment】handleClick 被触发 ========")
    console.log("multipleSelectVisible:", multipleSelectVisible)

    if (multipleSelectVisible) {
      console.log("多选模式，不执行下载")

      return
    }

    flashToast(t("下载中，请稍后"))
    console.log("文件路径:", message?.body?.path)
    console.log("文件名:", newName)
    console.log("即将调用 downloadFile...")

    // message?.body?.path && rawDownloadFile({ url: message.body.path, filename: message.body.name })
    message?.body?.path && downloadFile(message.body.path, newName)

    console.log("downloadFile 调用完成")
    console.log("========【FileMessageFragment】handleClick 结束 ========")

    // 因为多开情况 所以文件改为恒下载，不在尝试打开本地文件
    // if (direction === MessageDirectionType.OUTGOING && false) {
    //   message.body?.localPath &&
    //     window.__ELECTRON_CONTEXT_BRIDGE__?.openLocalFile({
    //       localPath: message.body.localPath,
    //       localPathWithoutFileName: message.body.localPathWithoutFileName as string,
    //     })
    // } else {
    //   // TODO 后期可以换成 electron 的文件下载
    //   message?.body?.path && downloadFile(message.body.path, message.body.name)
    // }
  }

  const cursorStyle = useMemo(() => {
    // return direction === MessageDirectionType.INCOMING ? "pointer" : message.body?.localPath ? "pointer" : "default"
    return "pointer"
  }, [direction, message])

  const isFailure = message.body?.uploadStatus === FileUploadOrDownloadStatus.FAILURE
  const fileType = message.body.type || message.body.name.split(".").pop() || message.body.ext

  return (
    <Grid
      width={200}
      height={58}
      bgcolor="fileMessageFragment.bgcolor"
      borderRadius={4}
      onContextMenu={onContextMenu}
      border={0.5}
      borderColor="fileMessageFragment.borderColor"
      px={12}
      py={5}
      container
      alignItems={"center"}
      gap={10}
      style={{ cursor: cursorStyle }}
      onClick={handleClick}
    >
      <Grid position={"relative"}>
        {isPending ? <Progress progress={Number(((message?.body?.progress || 0) * 100).toFixed(0))} /> : null}
        <NormalFileIcon fileType={fileType} />
      </Grid>
      <Grid flex={1}>
        <Box color="fileMessageFragment.mainFontColor" overflow="hidden" whiteSpace="nowrap" textOverflow="ellipsis">
          {isPending ? originalName : newName}
        </Box>

        {isFailure ? (
          <Box typography="fileMessageFragmentFileSize" color="error.main">
            {t("上传失败")}
          </Box>
        ) : (
          <Box typography="fileMessageFragmentFileSize" color="text.foreground">
            {formatFilesize(message?.body?.size || 0)}
          </Box>
        )}
      </Grid>
    </Grid>
  )
}
