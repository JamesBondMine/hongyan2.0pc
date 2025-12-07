import { useInViewport } from "ahooks"
import React, { useCallback, useEffect, useMemo, useRef } from "react"
import { useTranslation } from "react-i18next"

import { CardMessageFragment } from "~/App/View/ChatViewContent/CardMessgeFragment"
import { ChatViewContentGameStickers } from "~/App/View/ChatViewContent/ChatViewContentGameStickers"
import { ChatViewContentText } from "~/App/View/ChatViewContent/ChatViewContentTEXT"
import { FileMessageFragment } from "~/App/View/ChatViewContent/FileMessageFragment"
import { ForwardMessageFragment } from "~/App/View/ChatViewContent/ForwardMessageFragment"
import { GroupNoticeMessgeFragment } from "~/App/View/ChatViewContent/GroupNoticeMessgeFragment"
import { ImgVideoMessageFragment } from "~/App/View/ChatViewContent/ImgVideoMessageFragment"
import { LocationMessageFragment } from "~/App/View/ChatViewContent/LocationMessageFragment"
import { NetCallMessageFragment } from "~/App/View/ChatViewContent/NetCallMessageFragment"
import ChatViewContentOfReferenceMediaMessage from "~/App/View/ChatViewContentOfReferenceMediaMessage"
import { DecryptImage } from "~/components/DecryptImage"
import { MessageStatusIndicatorComponents } from "~/components/MessageCardOutgoing"
import { IMAGE_MESSAGE_LIMIT } from "~/constant"
import type { Message } from "~/entities"
import { MessageDirectionType } from "~/entities"
import {
  useGetUserById,
  useGetUserDisplayName,
  useIsFileMessageUploading,
  useMediaMessageInfo,
  useMessageById,
  useMessageSummary,
  useMultipleSelectVisible,
  useStopPropagation,
} from "~/hooks"
import { AtMessageObject } from "~/proto"
import { popupModule, setMessageDetailsModal } from "~/StateManager"
import { Box, Grid } from "~/system"
import { chatMessageContentGridProps, Entity, EntityId, makeAspectRatioLayout, makeFileUrl } from "~/utils"
import { htmlEscape } from "~/utils/common"
import { addReadMessage } from "~/utils/handleMessageRead"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"
import { OnContextMenuType } from "~/utils/types"

import { SystemNotificationsFragment } from "./SystemNotificationsFragment"
import { VoiceMessageFragment } from "./VoiceMessageFragment"

/**
 * 聊天视图内容属性
 */
export type ChatViewContentProp = {
  // 消息发送方向
  direction: MessageDirectionType
  // 消息
  message: Message
  // 右键菜单回调
  onContextMenu: OnContextMenuType
  // 当前index
  index: number
}

/**
 * 聊天视图内容
 *
 * @param props 聊天视图内容属性
 * @returns 聊天视图内容节点
 */
export const ChatViewContent: React.FC<ChatViewContentProp> = ({ direction, index, message, onContextMenu }) => {
  const { t } = useTranslation()
  // TODO: 以 message 形式传入引用，更改 message 为 messageDetails
  const referenceMessage = useMessageById(message.referenceId as string)
  // @ts-ignore
  const referenceSummary = useMessageSummary(message?.referenceId, false, "", referenceMessage)

  // 获取用户信息
  const user = useGetUserById(referenceMessage?.fromUserId)
  const { generateMediaMessageInfo } = useMediaMessageInfo()
  const getUserDisplayName = useGetUserDisplayName()

  const multipleSelectVisible = useMultipleSelectVisible()

  const isFileMessageUploading = useIsFileMessageUploading()

  /** 是否在上传中.. */
  const uploading = useMemo(() => {
    return isFileMessageUploading(message.id)
  }, [message])

  // 消息点击
  // const quickApplicationCreateChildWindow = (url: string) =>
  //   isElectronEnvironment &&
  //   window.__ELECTRON_CONTEXT_BRIDGE__ &&
  //   window.__ELECTRON_CONTEXT_BRIDGE__.createChildWindow({
  //     url: url,
  //     width: 500,
  //     height: 500,
  //   })

  useEffect(() => {
    // if (message?.type === "FILE" || message?.type === "VIDEO") {
    // if (message?.type === "VIDEO") { //预加载视频
    //   memoPreloadCacheFile(message?.body?.path || message?.body?.name || "", message.type)
    // }
  }, [message])

  const onMessageClick = useCallback(
    (id?: EntityId) => () => {
      if (id === undefined) {
        return
      }

      popupModule.dispatch(setMessageDetailsModal(id))
    },
    [],
  )

  const onMessageClickWithSP = useStopPropagation((e, id) => {
    if (multipleSelectVisible) return

    onMessageClick(id)()
  })

  // 消息已读
  const messageGridRef = useRef<HTMLDivElement>(null)
  const [inViewport] = useInViewport(messageGridRef, { threshold: 1 })

  // 消息已读回调函数
  // 可以随时调用，内置检查，满足以下条件时执行消息已读逻辑
  // 当前页面或应用（PC客户端）在前台，本条消息在视图中可见，其他人发来的消息，未读
  // DOM根结点获取焦点状态需要通过窗口获取焦点事件回调更新
  // 窗口获取焦点时再次调用消息已读回调函数
  // useEventListener("focus", onMessageReadCallback, { target: window })
  useEffect(() => {
    if (
      inViewport &&
      direction === "INCOMING" && // 方向为收到的消息
      !["NOTIFICATION"].includes(message.type) && // 通知类型的消息不进行触发已读逻辑
      !message.inComingRead
    ) {
      addReadMessage(message)
    }
  }, [direction, inViewport, message])

  const memoReferenceSummary = useMemo(() => {
    if (referenceMessage && ["RECALL", "DELETE"].includes(referenceMessage.type)) {
      let nickname = getUserDisplayName(user)

      if (nickname) {
        nickname = htmlEscape(nickname)
      }

      if (referenceMessage.type === "RECALL") return `${nickname}: ${t("该引用已撤回")}`

      return `${nickname}: ${t("该引用已删除")}`
    }

    if (referenceMessage?.type && ["VIDEO", "IMAGE", "GAME_STICKERS", "SRICKERS"].includes(referenceMessage.type)) {
      const pattern = new RegExp(`\\[${t("图片")}\\]|\\[${t("视频")}\\]|\\[${t("表情")}\\]`, "g")

      return referenceSummary?.replace(pattern, "")
    }

    return referenceSummary
  }, [referenceMessage, referenceSummary, user])

  if (!message.type) return null

  // 会话聊天图片加载失败，上报日志
  const onImageError = (imgUrl: string) => {
    const { ackMsgId, referenceId, id, body, conversationId, conversationType, fromUserId } = message
    delayLogReport(
      "会话聊天-图片加载失败",
      {
        message: { body, conversationId, conversationType, fromUserId, ackMsgId, id, referenceId },
        url: imgUrl,
        pathname: window.location.href,
      },
      LOG_TYPE.CUSTOM,
    )
  }

  switch (message.type) {
    case "TEXT":
    case "AT": {
      return (
        <Grid
          ref={messageGridRef}
          display={"inline-block"}
          px={12}
          py={6}
          borderRadius={4}
          typography="messageCardContent"
          sx={{
            cursor: multipleSelectVisible ? "pointer" : "text",
            userSelect: "text",
            wordBreak: "break-word",
          }}
          onContextMenu={onContextMenu}
          {...chatMessageContentGridProps(direction)}
        >
          {referenceSummary && (
            <Grid
              container
              flexDirection="column"
              flexWrap="nowrap"
              gap={4}
              sx={{ cursor: "default", userSelect: "none" }}
            >
              <Grid container alignItems="center" flexWrap="nowrap" flexGrow={1}>
                <Grid
                  ml={2}
                  mr={3}
                  flexShrink={0}
                  width="1px"
                  height={10}
                  borderRadius={4}
                  bgcolor={`messageContent.${direction.toLocaleLowerCase()}ReferenceIndicatorForeground`}
                  sx={{ cursor: "pointer" }}
                  onClick={(e) => onMessageClickWithSP(e, referenceMessage?.id)}
                />
                {/* emoji 表情图片需要以html渲染 */}
                <Box
                  typography="messageCardContentReference"
                  overflow="hidden"
                  textOverflow="ellipsis"
                  // whiteSpace="nowrap"
                  sx={{ opacity: 0.8 }}
                  dangerouslySetInnerHTML={{ __html: memoReferenceSummary || "" }}
                />
              </Grid>
              {(referenceMessage?.type === "IMAGE" || referenceMessage?.type === "VIDEO") && (
                <ChatViewContentOfReferenceMediaMessage
                  onMessageClick={onMessageClickWithSP}
                  message={referenceMessage}
                  onError={onImageError}
                />
              )}
              {referenceMessage?.type === "GAME_STICKERS" && (
                <ChatViewContentGameStickers message={referenceMessage} isShowResult />
              )}
              {referenceMessage?.type === "SRICKERS" && referenceMessage && (
                <DecryptImage
                  detailPath={referenceMessage.body.img}
                  sx={{ width: 40, height: 40, objectFit: "contain" }}
                />
              )}
            </Grid>
          )}
          <ChatViewContentText
            message={message as Entity<AtMessageObject>}
            key={message.id}
            isReceive={direction === "INCOMING"}
          />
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
      let extraProps: { width?: number; height?: number } = {
        height: formatHeight,
        width: formatWidth,
      }

      if (!isVideo) extraProps = makeAspectRatioLayout(originWidth, originHeight)

      return (
        <>
          <Grid
            ref={messageGridRef}
            container={true}
            position="relative"
            sx={{
              cursor: "pointer",
              width: `min(100% - 22px,${extraProps.width}px)`,
              aspectRatio: originWidth! / originHeight!,
            }}
          >
            <Grid
              container
              alignItems="center"
              justifyContent="center"
              onContextMenu={onContextMenu}
              onClick={(e) => {
                if (multipleSelectVisible && uploading) return

                onMessageClickWithSP(e, message.id)
              }}
              {...chatMessageContentGridProps(direction)}
              sx={{ width: "100%", height: "100%", borderRadius: 8, overflow: "hidden" }}
            >
              <ImgVideoMessageFragment
                message={message}
                extraProps={{ width: "100%", height: "100%" }}
                displayPath={displayPath}
                onImageError={onImageError}
              />
            </Grid>
            {direction === "OUTGOING" && !uploading && (
              <div style={{ position: "absolute", left: -22, bottom: 0 }}>
                <MessageStatusIndicatorComponents message={message} />
              </div>
            )}
          </Grid>
        </>
      )
    }
    case "LOCATION":
      return (
        <Grid ref={messageGridRef}>
          <LocationMessageFragment message={message} onContextMenu={onContextMenu} direction={direction} />
        </Grid>
      )
    case "FILE":
      return (
        <Grid ref={messageGridRef}>
          <FileMessageFragment key={message.id} message={message} onContextMenu={onContextMenu} direction={direction} />
        </Grid>
      )
    case "CARD":
      return (
        <Grid ref={messageGridRef} overflow={"hidden"} maxWidth={"100%"}>
          <CardMessageFragment message={message} onContextMenu={onContextMenu} direction={direction} />
        </Grid>
      )
    case "VOICE":
      return (
        <Grid ref={messageGridRef}>
          <VoiceMessageFragment message={message} index={index} direction={direction} onContextMenu={onContextMenu} />
        </Grid>
      )
    case "FORWARD":
      return (
        <Grid ref={messageGridRef} overflow={"hidden"} maxWidth={"100%"}>
          <ForwardMessageFragment message={message} onContextMenu={onContextMenu} />
        </Grid>
      )
    case "NET_CALL":
      return (
        <Grid ref={messageGridRef}>
          <NetCallMessageFragment message={message} direction={direction} onContextMenu={onContextMenu} />
        </Grid>
      )
    case "SYSTEM_NOTIFICATIONS":
      return (
        <Grid ref={messageGridRef}>
          <SystemNotificationsFragment message={message} />
        </Grid>
      )
    case "GROUP_NOTIFICATION":
      return (
        <Grid ref={messageGridRef} maxWidth={"100%"}>
          <GroupNoticeMessgeFragment message={message} />
        </Grid>
      )
    // case "NOTIFICATION":
    //   return (
    //     <Grid ref={messageGridRef}>
    //       <GroupNoticeMessgeFragment message={message as unknown as GroupNotificationsType} />
    //     </Grid>
    //   )
    case "SRICKERS": {
      const { displayPath } = generateMediaMessageInfo(message, IMAGE_MESSAGE_LIMIT.SRICKERS_HEIGHT.MAX)

      return (
        <>
          <Grid
            ref={messageGridRef}
            container={true}
            alignItems="center"
            justifyContent="center"
            position="relative"
            borderRadius={8}
            overflow="hidden"
            onContextMenu={onContextMenu}
            sx={{ cursor: "pointer", flexGrow: 0, background: "none", border: "none" }}
            width={102}
            height={102}
            xs={"auto"}
            onClick={(e) => {
              if (multipleSelectVisible) return

              onMessageClickWithSP(e, message.id)
            }}
            {...chatMessageContentGridProps(direction)}
          >
            <DecryptImage
              detailPath={makeFileUrl(displayPath)}
              sx={{ width: 102, height: 102, objectFit: "contain" }}
            />
          </Grid>
        </>
      )
    }
    case "GAME_STICKERS": {
      return (
        <Grid
          ref={messageGridRef}
          display={"inline-block"}
          px={12}
          py={6}
          borderRadius={4}
          typography="messageCardContent"
          sx={{
            cursor: multipleSelectVisible ? "pointer" : "text",
            userSelect: "text",
            wordBreak: "break-word",
          }}
          onContextMenu={onContextMenu}
        >
          <ChatViewContentGameStickers message={message} />
        </Grid>
      )
    }
    default:
      console.error("不支持的消息类型-ChatViewContent", message)

      return <Grid />
  }
}
