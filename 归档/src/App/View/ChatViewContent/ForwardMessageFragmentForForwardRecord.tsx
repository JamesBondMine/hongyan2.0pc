import { useToggle } from "ahooks"
import { pick } from "lodash"
import React, { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { receivedData } from "~/App/Popup/ChildModal"
import { AtMessageFragment } from "~/App/View/ChatViewContent/AtMessageFragment/AtMessageFragment"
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
import { AtMessage, ForwardMessage, IMChatMessage, IMChatMessage_MessageType, TextMessage } from "~/proto/im_message"
import { FileUploadOrDownloadStatus } from "~/services/java/biz-sdk/FileService"
import { useAppSelector } from "~/store"
import { Grid } from "~/system"
import { replaceEmojiMark } from "~/utils"
import { htmlEscape } from "~/utils/common"
import { OnContextMenuType } from "~/utils/types"

type ForwardMessageFragmentProps = {
  message: Message
  onContextMenu: OnContextMenuType
  handleMessageNext: (msg: IMChatMessage[], title: string) => void
}
export const ForwardMessageFragmentForForwardModal: React.FC<ForwardMessageFragmentProps> = ({
  message,
  onContextMenu,
  handleMessageNext,
}) => {
  const { messageList, title } = message.body as ForwardMessage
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
    let nickname = nick

    if (nickname) {
      nickname = htmlEscape(nickname)
    }

    switch (mType) {
      case IMChatMessage_MessageType.ForwardMessage:
        return `${nickname}: [${t("会话记录")}]`
      case IMChatMessage_MessageType.ImageMessage:
        return `${nickname}: [${t("图片")}]`
      case IMChatMessage_MessageType.AtMessage: {
        // @ts-ignore
        return <AtMessageFragment atMessage={body?.atMessage as AtMessage} nick={nickname} />
      }
      case IMChatMessage_MessageType.TextMessage:
        // @ts-ignore
        return `${nickname}: ${replaceEmojiMark((body?.textMessage as TextMessage)?.content)}`
      case IMChatMessage_MessageType.VideoMessage:
        return `${nickname}: [${t("视频")}]`
      case IMChatMessage_MessageType.FileMessage:
        return `${nickname}: [${t("文件")}]`
      case IMChatMessage_MessageType.GEOMessage:
        return `${nickname}: [${t("定位信息")}]`
      case IMChatMessage_MessageType.CardMessage:
        return `${nickname}: [${t("个人名片")}]`
    }
  }

  const handleCheckDetail = useStopPropagation(() => {
    if (isNotAllowToView) return

    handleMessageNext(messageList, title)

    // if (message.type === "FORWARD") {
    //   updateMultipleDeepLength(multipleDeepLength + 1)
    // }
  })

  const MediaDetailModalProps = {
    ...pick(fileObject, ["width", "height", "url", "type"]),
    setVisible,
  }

  const isNotAllowToView = useMemo(() => {
    const receivedData: receivedData = Storage.get("MESSAGE")

    return receivedData.deepLength >= 3
    // return multipleDeepLength >= 3
  }, [multipleDeepLength])
  const { isPlatformMobile } = useAppSelector((state) => state.app)

  return (
    <Grid
      bgcolor={"forwardMessage.bgcolor"}
      p={10}
      borderRadius={4}
      width={isPlatformMobile ? 205 : 252}
      sx={{ cursor: "pointer" }}
    >
      <Grid onClick={multipleSelectVisible ? undefined : handleCheckDetail} onContextMenu={onContextMenu}>
        {isNotAllowToView ? null : (
          <Grid typography={"larger"} container gap={4} height={22} alignItems={"center"} mb={6}>
            <Grid width={3} height={14} bgcolor={"primary.main"} borderRadius={4} />
            <SingleLineEllipsisGrid flex={1}>{title}</SingleLineEllipsisGrid>
          </Grid>
        )}
        <Grid>
          {isNotAllowToView
            ? `[${t("该消息暂不支持查看")}]`
            : messageList.slice(0, 4).map((imChatMessage: IMChatMessage, index) => {
                return (
                  // emoji 表情图片需要渲染为 html
                  <SingleLineEllipsisGrid
                    typography={"smaller"}
                    key={index}
                    color={"forwardMessage.messageListItem.color"}
                    my={4}
                    dangerouslySetInnerHTML={{ __html: getMessageDetailItem(imChatMessage) || "" }}
                  />
                )
              })}
        </Grid>
      </Grid>
      {visibleOfMediaDetailModal && <MediaDetailModal {...MediaDetailModalProps} />}
    </Grid>
  )
}
