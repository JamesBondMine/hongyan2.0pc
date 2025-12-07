import React, { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { CardMessageFragment } from "~/App/View/ChatViewContent/CardMessgeFragment"
import { FileMessageFragment } from "~/App/View/ChatViewContent/FileMessageFragment"
import { ForwardMessageFragmentForForwardModal } from "~/App/View/ChatViewContent/ForwardMessageFragmentForForwardRecord"
import { LocationMessageFragment } from "~/App/View/ChatViewContent/LocationMessageFragment"
import { VoiceMessageFragment } from "~/App/View/ChatViewContent/VoiceMessageFragment"
import { EntityAvatar } from "~/components"
import { DecryptImage } from "~/components/DecryptImage"
import { ALL_MEMBERS_ID } from "~/components/MessageTextArea/util"
import { IMAGE_MESSAGE_LIMIT } from "~/constant"
import { buildConversationId, Message, MessageDirectionType } from "~/entities"
import { useGetUserDisplayName, useMediaMessageInfo, useStopPropagation } from "~/hooks"
import { CONVERSATION_TYPE_LOOKUP } from "~/proto"
import { IMChatMessage } from "~/proto/im_message"
import { parseMessageObject } from "~/proto/parseMessageObject"
import { session } from "~/session"
import { Box, Grid } from "~/system"
import {
  addLinkStyle,
  chatMessageContentGridProps,
  formatConversationDate,
  makeFileUrl,
  renderTextMessageContent,
  replaceEmojiMark,
} from "~/utils"
import { htmlEscape } from "~/utils/common"

import { ImgVideoMessageFragment } from "../ImgVideoMessageFragment"

type MessageRecordItemProps = {
  imChatMessage: IMChatMessage
  handlePreviewMedia?: (message: Message) => void | undefined
  setVisible?: (flag: boolean) => void | undefined
  index: number
  handleMessageNext: (msg: IMChatMessage[], title: string) => void
}

export const MessageRecordItem: React.FC<MessageRecordItemProps> = ({
  imChatMessage,
  handlePreviewMedia,
  setVisible,
  index,
  handleMessageNext,
}) => {
  const { t } = useTranslation()
  const [imageLoading, setImageLoading] = useState(true)
  const generateMessageFromImChatMessage = (iMChatMessage: IMChatMessage) => {
    const {
      sMsgId: id,
      from: fromUserId,
      to: toUserId,
      cType: rawType,
      sendTime: timestamp,
      mType: messageType,
      body: messageBody,
      referenceMsgId,
    } = iMChatMessage
    // 查询会话类型和反序列化消息对象
    const conversationType = CONVERSATION_TYPE_LOOKUP[rawType]
    // 合并转发后图片类型定义
    // const newMessageBody = messageBody.oneofKind = "stickersMessage"? : messageBody
    const messageObject = parseMessageObject(messageType, messageBody)

    if (!conversationType || !messageObject) {
      return
    }

    // 构造消息 Entity
    const targetId = toUserId === session.userId ? fromUserId : toUserId
    const conversationId = buildConversationId(conversationType, targetId)
    const referenceId = referenceMsgId || undefined
    const message: Message = {
      id,
      conversationType,
      conversationId,
      targetId,
      fromUserId,
      timestamp,
      referenceId,
      ...messageObject,
    }

    return message
  }
  const sender = useMemo(() => {
    return {
      username: "",
      id: imChatMessage.from,
      nickname: imChatMessage.nick || "",
      avatar:
        Storage.get("MESSAGE") && !imChatMessage.icon.startsWith("http")
          ? Storage.get("MESSAGE").config.http + imChatMessage.icon
          : imChatMessage.icon,
    }
  }, [imChatMessage])

  const message = generateMessageFromImChatMessage(imChatMessage)
  const direction =
    imChatMessage.from !== session.userId ? MessageDirectionType.INCOMING : MessageDirectionType.OUTGOING
  const { generateMediaMessageInfo } = useMediaMessageInfo()

  const onMessageClickWithSP = useStopPropagation(() => {
    message && handlePreviewMedia && handlePreviewMedia(message)
    setVisible && setVisible(true)
  })
  const getUserDisplayName = useGetUserDisplayName()

  const renderMessageContent = (message: Message) => {
    switch (message.type) {
      case "TEXT": {
        const { content, translate = "" } = message.body
        const messageContent = translate || content
        const messageContentHtmlEscape = htmlEscape(messageContent)
        const messageText = renderTextMessageContent({
          content: messageContentHtmlEscape,
          atRecord: {},
          plainMapper: (plain: string, index: number) => {
            //添加网址样式
            const plain1 = addLinkStyle(plain)

            // 需要显示全部空格，所以使用HTML方式渲染
            return <Box component={"span"} key={index} dangerouslySetInnerHTML={{ __html: replaceEmojiMark(plain1) }} />
          },
        })

        return <Grid>{messageText}</Grid>
      }
      case "AT": {
        const { content, atRecord = {}, translate = "" } = message.body

        return (
          <Grid container>
            {renderTextMessageContent({
              content: translate || content,
              atRecord,
              atMapper: (userId, nickname) => (
                <Grid color={"primary.main"} mr={5}>
                  <em key={userId}>@{userId == ALL_MEMBERS_ID ? t("所有人") : nickname}</em>
                </Grid>
              ),
              plainMapper: (plain, index) => (
                <Box key={index} dangerouslySetInnerHTML={{ __html: replaceEmojiMark(plain) }} />
              ), // 需要显示全部空格，所以使用HTML方式渲染
            })}
          </Grid>
        )
      }
      case "IMAGE":
      case "VIDEO": {
        const { formatWidth, formatHeight, displayPath, originHeight, originWidth } = generateMediaMessageInfo(
          message,
          IMAGE_MESSAGE_LIMIT.HEIGHT.MAX,
        )
        const isVideo = message.type === "VIDEO"

        // 保证视频消息首页图片的宽高比例
        const extraProps: { width?: number; height?: number } = {
          height: formatHeight,
          width: formatWidth,
        }

        if (!displayPath) return

        if (!isVideo) {
          if ((originHeight as number) < IMAGE_MESSAGE_LIMIT.HEIGHT.MAX) {
            delete extraProps["height"]
          }

          if ((originWidth as number) < IMAGE_MESSAGE_LIMIT.WIDTH.MAX) {
            delete extraProps["width"]
          }
        }

        return (
          <>
            <Grid
              container={true}
              alignItems="center"
              justifyContent="center"
              position="relative"
              minWidth={IMAGE_MESSAGE_LIMIT.WIDTH.MIN}
              minHeight={IMAGE_MESSAGE_LIMIT.HEIGHT.MIN}
              borderRadius={8}
              overflow="hidden"
              maxWidth={IMAGE_MESSAGE_LIMIT.WIDTH.MAX}
              maxHeight={IMAGE_MESSAGE_LIMIT.HEIGHT.MAX}
              onContextMenu={undefined}
              sx={{ cursor: "pointer", flexGrow: 0 }}
              xs={"auto"}
              onClick={onMessageClickWithSP}
              {...extraProps}
              {...chatMessageContentGridProps(direction)}
            >
              <ImgVideoMessageFragment message={message} extraProps={extraProps} displayPath={displayPath} />
            </Grid>
          </>
        )
      }
      case "LOCATION":
        return <LocationMessageFragment message={message} onContextMenu={undefined} direction={direction} />
      case "FILE":
        return <FileMessageFragment message={message} onContextMenu={undefined} direction={direction} />
      case "CARD":
        return <CardMessageFragment message={message} onContextMenu={undefined} direction={direction} />
      case "VOICE":
        return (
          <Grid maxWidth={190}>
            <VoiceMessageFragment index={index} message={message} direction={direction} onContextMenu={undefined} />
          </Grid>
        )
      case "SRICKERS": {
        const { displayPath } = generateMediaMessageInfo(message, IMAGE_MESSAGE_LIMIT.SRICKERS_HEIGHT.MAX)

        return (
          <>
            <Grid
              container={true}
              alignItems="center"
              justifyContent="center"
              position="relative"
              borderRadius={8}
              overflow="hidden"
              sx={{ cursor: "pointer", flexGrow: 0, background: "none", border: "none" }}
              width={102}
              height={102}
              xs={"auto"}
              {...chatMessageContentGridProps(direction)}
            >
              <DecryptImage
                detailPath={makeFileUrl(displayPath)}
                sx={{ width: 102, height: 102, objectFit: "contain" }}
              />
            </Grid>
          </>
        )
        // eslint-disable-next-line no-case-declarations
        // const { img } = message.body

        // return (
        //   <Grid maxWidth={190}>
        //     <Image
        //       src={makeFileUrl(img)}
        //       sx={{ width: 102, height: 102 }}
        //       onLoad={() => {
        //         setImageLoading(false)
        //       }}
        //     />
        //   </Grid>
        // )
      }
      case "FORWARD":
        return (
          <ForwardMessageFragmentForForwardModal
            message={message}
            onContextMenu={undefined}
            handleMessageNext={handleMessageNext}
          />
        )
    }
  }

  return (
    <Grid
      container
      gap={10}
      justifyContent={"space-between"}
      minHeight={80}
      borderBottom={1}
      py={20}
      borderColor={"forwardMessageRecordModal.messageRecordItem.borderColor"}
      sx={{ cursor: "default" }}
    >
      <Grid container gap={10}>
        <EntityAvatar entity={sender} size={32} sx={{ cursor: "pointer" }} onClick={undefined} />
      </Grid>
      <Grid flex={1}>
        <Grid typography={"smaller"} color={"forwardMessage.messageListItem.color"}>
          {sender ? getUserDisplayName(sender) : null}
        </Grid>
        <Grid typography={"common"} mt={4} sx={{ wordBreak: "break-all" }}>
          {message ? renderMessageContent(message) : null}
        </Grid>
        <Grid mt={4} typography={"smaller"} color={"forwardMessage.messageListItem.color"}>
          {message?.timestamp ? formatConversationDate(message.timestamp) : null}
        </Grid>
      </Grid>
    </Grid>
  )
}
