import { useToggle } from "ahooks"
import { pick } from "lodash"
import React, { useState } from "react"
import { useTranslation } from "react-i18next"

import { AtMessageFragment } from "~/App/View/ChatViewContent/AtMessageFragment/AtMessageFragment"
import { ForwardMessageRecordModal } from "~/App/View/ChatViewContent/ForwardMessageRecordModal/ForwardMessageRecordModal"
import { FileUploadType } from "~/App/View/GroupSendingAssistant/FileUpload"
import { MediaDetailModal } from "~/components/MediaDetialModal/MediaMetialModal"
import { SingleLineEllipsisGrid } from "~/components/SingleLineEllipsisGrid/SingleLineEllipsisGrid"
import { MEDIA_TYPE } from "~/constant"
import { Message } from "~/entities"
import {
  useMultipleDeepLength,
  useMultipleSelectVisible,
  useStopPropagation,
  useUpdateMultipleDeepLength,
} from "~/hooks"
import {
  AtMessage,
  FileMessage,
  ForwardMessage,
  ImageMessage,
  IMChatMessage,
  IMChatMessage_MessageType,
  VideoMessage,
} from "~/proto/im_message"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { session } from "~/session"
import { useAppSelector } from "~/store"
import { Box, Grid } from "~/system"
import { addLinkStyle, createChildWindows, renderTextMessageContent, replaceEmojiMark } from "~/utils"
import { createRouteLink, htmlEscape } from "~/utils/common"
import { isElectronEnvironment } from "~/utils/electron"
import { OnContextMenuType } from "~/utils/types"

type ForwardMessageFragmentProps = {
  message: Message
  onContextMenu: OnContextMenuType
}
export const ForwardMessageFragment: React.FC<ForwardMessageFragmentProps> = ({ message, onContextMenu }) => {
  const { messageList, title, id } = message.body as ForwardMessage & { id: string }
  const [detailVisible, { set: setDetailVisible }] = useToggle(false)
  const { t } = useTranslation()
  const [visibleOfMediaDetailModal, { set: setVisible }] = useToggle(false)
  const multipleDeepLength = useMultipleDeepLength()
  const multipleSelectVisible = useMultipleSelectVisible()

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

  const updateMultipleDeepLength = useUpdateMultipleDeepLength()

  const getMessageDetailItem = (imChatMessage: IMChatMessage) => {
    const { mType, nick, body } = imChatMessage

    switch (mType) {
      case IMChatMessage_MessageType.ForwardMessage:
        return `${nick}: [${t("会话记录")}]`
      case IMChatMessage_MessageType.ImageMessage:
        return `${nick}: [${t("图片")}]`
      case IMChatMessage_MessageType.TextMessage: {
        if (body.oneofKind === "textMessage") {
          const { content, translate } = body.textMessage

          const messageContent = translate || content
          const messageContentHtmlEscape = htmlEscape(messageContent)
          const messageText = renderTextMessageContent({
            content: messageContentHtmlEscape,
            atRecord: {},
            plainMapper: (plain: string, index: number) => {
              //添加网址样式
              const plain1 = addLinkStyle(plain)

              // 需要显示全部空格，所以使用HTML方式渲染
              return (
                <Box component={"span"} key={index} dangerouslySetInnerHTML={{ __html: replaceEmojiMark(plain1) }} />
              )
            },
          })

          return (
            <Grid>
              <Box component={"span"}>{nick}: </Box>
              <Box component={"span"}>{messageText}</Box>
            </Grid>
          )
        }

        return ""
      }
      case IMChatMessage_MessageType.AtMessage: {
        // @ts-ignore
        return <AtMessageFragment atMessage={body?.atMessage as AtMessage} nick={nick} />
      }
      case IMChatMessage_MessageType.VideoMessage:
        return `${nick}: [${t("视频")}]`
      case IMChatMessage_MessageType.VoiceMessage:
        return `${nick}: [${t("语音")}]`
      case IMChatMessage_MessageType.FileMessage:
        return `${nick}: [${t("文件")}]`
      case IMChatMessage_MessageType.StickersMessage:
      case IMChatMessage_MessageType.GameStickersMessage:
        return `${nick}: [${t("表情")}]`
      case IMChatMessage_MessageType.GEOMessage:
        return `${nick}: [${t("定位信息")}]`
      case IMChatMessage_MessageType.CardMessage:
        return `${nick}: [${t("个人名片")}]`
    }
  }
  // const data = localStorage.getItem(OssStorage.HTTP_NETWORK)
  // const config = JSON.parse(data as any)
  // const createChildWindows = (url: string) =>
  //   isElectronEnvironment &&
  //   window.__ELECTRON_CONTEXT_BRIDGE__ &&
  //   window.__ELECTRON_CONTEXT_BRIDGE__.createChildWindows({
  //     url: url,
  //     width: 420,
  //     height: 460,
  //     userAgent: IPhoneUserAgent,
  //     messageList,
  //     config,
  //   })
  const handleCheckDetail = useStopPropagation(() => {
    if (isElectronEnvironment) {
      const msgId = String(message.id)
      const url = createRouteLink("/childModal")
      // 打开子窗口
      createChildWindows({
        currentUserId: session.userId,
        url,
        uniqueId: msgId,
        msgId,
        modalTitle: t("会话记录"),
        title,
        messageList,
        deepLength: 1,
      })
    } else {
      setDetailVisible(true)

      if (message.type === "FORWARD") {
        updateMultipleDeepLength(multipleDeepLength + 1)
      }
    }
  })

  const handleCloseDetail = () => {
    updateMultipleDeepLength(multipleDeepLength - 1)
    setDetailVisible(false)
  }
  const MediaDetailModalProps = {
    ...pick(fileObject, ["width", "height", "url", "type"]),
    setVisible,
  }

  const handlePreviewMedia = (message: Message) => {
    const body = message?.body as ImageMessage & VideoMessage & FileMessage
    setFileObject({
      ...fileObject,
      width: body?.width,
      height: body?.height,
      url: body?.path,
      type: message.type === "IMAGE" ? MEDIA_TYPE.IMAGE : MEDIA_TYPE.VIDEO,
    })
    setVisible(true)
  }
  const { isPlatformMobile } = useAppSelector((state) => state.app)

  return (
    <Grid
      bgcolor={"forwardMessage.bgcolor"}
      p={10}
      borderRadius={4}
      width={isPlatformMobile ? 205 : 252}
      sx={{ cursor: "pointer" }}
    >
      <Grid onContextMenu={onContextMenu} onClick={multipleSelectVisible ? undefined : handleCheckDetail}>
        <Grid typography={"larger"} container gap={4} height={22} alignItems={"center"} mb={6}>
          <Grid width={3} height={14} bgcolor={"primary.main"} borderRadius={4} />
          <SingleLineEllipsisGrid flex={1} color={"forwardMessage.messageListItem.color"}>
            {title}
          </SingleLineEllipsisGrid>
        </Grid>
        <Grid>
          {messageList.slice(0, 4).map((imChatMessage: IMChatMessage, index: number) => {
            return (
              <SingleLineEllipsisGrid
                typography={"smaller"}
                key={index}
                color={"forwardMessage.messageListItem.color"}
                my={4}
              >
                {getMessageDetailItem(imChatMessage)}
              </SingleLineEllipsisGrid>
            )
          })}
        </Grid>
      </Grid>

      {detailVisible ? (
        <ForwardMessageRecordModal
          messageList={messageList}
          modalTitle={t("会话记录")}
          title={title}
          handleClose={handleCloseDetail}
          handlePreviewMedia={handlePreviewMedia}
          setVisible={setVisible}
          multipleDeepLength={0}
        />
      ) : null}

      {visibleOfMediaDetailModal && <MediaDetailModal {...MediaDetailModalProps} />}
    </Grid>
  )
}
