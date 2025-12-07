import React, { useMemo } from "react"
import { useTranslation } from "react-i18next"

import NormalFileIcon from "~/App/Popup/SendFileConfirmationModal/NormalFileIcon"
import { Progress } from "~/App/View/ChatViewContent/Progress"
import type { FileMessageType } from "~/entities"
import { useMultipleSelectVisible } from "~/hooks"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { Box, Grid } from "~/system"
import { formatFilesize } from "~/utils"
import { downloadFile } from "~/utils/downloadFile"

type FileCollectProps = {
  message: FileMessageType
}
/**
 * 文件消息收藏
 * @constructor
 */
export const FileCollect: React.FC<FileCollectProps> = ({ message }) => {
  const multipleSelectVisible = useMultipleSelectVisible()
  const FileType = useMemo(() => {
    if (message.body?.path) {
      const partsList = message.body.path.split(".")

      if (partsList[1]) {
        return partsList[1]
      }
    }

    return "default"
  }, [message.body?.path])
  const isPending = useMemo(() => {
    return (
      message.body?.uploadStatus === FileUploadOrDownloadStatus.PENDING ||
      message.body?.downloadStatus === FileUploadOrDownloadStatus.PENDING
    )
  }, [message])

  const handleClick = () => {
    if (multipleSelectVisible) return

    // TODO 后期可以换成 electron 的文件下载
    message?.body?.path && downloadFile(message.body.path, message.body.name, true)
  }

  return (
    <Grid
      width={200}
      height={58}
      bgcolor="fileMessageFragment.bgcolor"
      borderRadius={4}
      px={12}
      py={5}
      container
      alignItems={"center"}
      gap={10}
      style={{ cursor: "pointer" }}
      onClick={handleClick}
    >
      <Grid position={"relative"}>
        {isPending ? <Progress progress={Number(((message?.body?.progress || 0) * 100).toFixed(0))} /> : null}
        <NormalFileIcon fileType={FileType} />
      </Grid>
      <Grid flex={1}>
        <Box color="#333333" overflow="hidden" whiteSpace="nowrap" textOverflow="ellipsis" fontSize="15px">
          {message.body.name}
        </Box>
        <Box typography="fileMessageFragmentFileSize" color="#999999" marginTop="5px" fontSize="12px">
          {formatFilesize(message.body.size)}
        </Box>
      </Grid>
    </Grid>
  )
}
