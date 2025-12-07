import { useToggle } from "ahooks"
import { t } from "i18next"
import React, { useEffect, useState } from "react"
import Storage from "store"

import { MEDIA_TYPE } from "~/constant"
import { Message } from "~/entities"
import { useMultipleDeepLength, useUpdateMultipleDeepLength } from "~/hooks"
import { FileMessage, IMChatMessage, ImageMessage, VideoMessage } from "~/proto/im_message"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { OSS_CONFIG_TYPE } from "~/services/java/oss-sdk/type"
import { Grid } from "~/system"

import { ForwardMessageRecordModal } from "../View/ChatViewContent/ForwardMessageRecordModal/ForwardMessageRecordModal"
import { FileUploadType } from "../View/GroupSendingAssistant/FileUpload"

import { ReactComponent as CloseIcon } from "./assets/windowClose.svg"
import { ReactComponent as MaximizeIcon } from "./assets/windowMaximize.svg"
import { ReactComponent as MinimizeIcon } from "./assets/windowMinimize.svg"
import { ChildMessageDetailsModal } from "./ChildMessageDetailsModal"

export type receivedData = {
  id: string
  modalTitle: string
  currentUserId: string
  title: string
  messageList: IMChatMessage[]
  config: any
  deepLength: number
  msgId: string
  loadUrl: string
}

export const ChildModal: React.FC = () => {
  const [receivedData, setReceivedData] = useState<receivedData>()
  const [detailVisible, { set: setDetailVisible }] = useToggle(false)
  const [fileObject, setFileObject] = useState<FileUploadType>({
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
  })
  const [visibleOfMediaDetailModal, { set: setVisible }] = useToggle(false)
  const multipleDeepLength = useMultipleDeepLength()
  const updateMultipleDeepLength = useUpdateMultipleDeepLength()

  useEffect(() => {
    const data = Storage.get("MESSAGE")
    setReceivedData(data) // 将接收到的消息存储在状态中
    Storage.set("HTTP_NETWORK", data?.config)
    Storage.set("CURRENT_USERID", data?.currentUserId)
  }, [])

  if (!receivedData) return null

  const handleCloseDetail = () => {
    updateMultipleDeepLength(multipleDeepLength - 1)
    setDetailVisible(false)
  }

  const handlePreviewMedia = (message: Message) => {
    if (!receivedData) return null

    const body = message?.body as ImageMessage & VideoMessage & FileMessage
    const ossConfigType = receivedData.config?.data?.oss_config_type as OSS_CONFIG_TYPE
    const isMinIo = ossConfigType === OSS_CONFIG_TYPE.MINIO
    setFileObject({
      ...fileObject,
      width: body?.width,
      height: body?.height,
      url: isMinIo ? Storage.get("HTTP_NETWORK").http + body?.path : body?.path,
      type: message.type === "IMAGE" ? MEDIA_TYPE.IMAGE : MEDIA_TYPE.VIDEO,
    })
    setVisible(true)
  }

  // 关闭窗口
  const handleClose = () => {
    window.close()
  }

  // 最小化窗口
  const handleMinimize = () => {
    window.__ELECTRON_CONTEXT_BRIDGE_CHILD__ &&
      window.__ELECTRON_CONTEXT_BRIDGE_CHILD__.minimize({
        uniqueId: receivedData.id,
        deepLength: receivedData.deepLength,
        msgId: receivedData.msgId,
      })
  }

  // 切换全屏窗口
  const handleToggleMaximize = () => {
    window.__ELECTRON_CONTEXT_BRIDGE_CHILD__ &&
      window.__ELECTRON_CONTEXT_BRIDGE_CHILD__.toggleMaximize({
        uniqueId: receivedData.id,
        deepLength: receivedData.deepLength,
        msgId: receivedData.msgId,
      })
  }

  return (
    <Grid container width={"100vw"} height={"100vh"} flexDirection="column" flexWrap="nowrap" position={"relative"}>
      {/* 快捷操作和拖拽区域 */}
      <Grid container position={"absolute"} width={"100%"} height={40} zIndex={999}>
        {/* 快捷操作 */}
        <Grid container gap={8} mx={16} alignItems={"center"}>
          {/* 关闭按钮 */}
          <Grid
            container
            width={12}
            height={12}
            justifyContent={"center"}
            alignItems={"center"}
            borderRadius={"100%"}
            onClick={handleClose}
            sx={{
              background: "#ff3b30",
              cursor: "pointer",
            }}
          >
            <CloseIcon />
          </Grid>
          {/* 最小化按钮 */}
          <Grid
            container
            width={12}
            height={12}
            justifyContent={"center"}
            alignItems={"center"}
            borderRadius={"100%"}
            onClick={handleMinimize}
            sx={{
              background: "#ffcc00",
              cursor: "pointer",
            }}
          >
            <MinimizeIcon />
          </Grid>
          {/* 全屏按钮 */}
          <Grid
            container
            width={12}
            height={12}
            justifyContent={"center"}
            alignItems={"center"}
            borderRadius={"100%"}
            onClick={handleToggleMaximize}
            sx={{
              background: "#34c759",
              cursor: "pointer",
            }}
          >
            <MaximizeIcon />
          </Grid>
        </Grid>
        {/* 拖拽区域 */}
        <Grid flexGrow={1} height={40} data-webkit-app-region-drag={true} />
      </Grid>
      {/* 标题栏 */}
      <Grid
        container
        flexShrink={0}
        height={40}
        justifyContent={"center"}
        alignItems={"center"}
        sx={{ background: "#fff" }}
      >
        {receivedData.modalTitle}
      </Grid>
      {/* 会话内容列表 */}
      <ForwardMessageRecordModal
        messageList={receivedData.messageList}
        modalTitle={receivedData.modalTitle}
        title={receivedData.title}
        multipleDeepLength={receivedData.deepLength}
        handleClose={handleCloseDetail}
        handlePreviewMedia={handlePreviewMedia}
        setVisible={setVisible}
      />
      {/* 弹窗内容 */}
      {visibleOfMediaDetailModal && <ChildMessageDetailsModal fileObject={fileObject} setVisible={setVisible} />}
    </Grid>
  )
}
