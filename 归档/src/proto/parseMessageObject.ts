import { session } from "~/session"

import { IMChatMessage, IMChatMessage_MessageType } from "./im_message"
import type { AtMessageObject, MessageObject } from "./types"

/**
 * 反序列化消息对象
 *
 * @param type 聊天消息类型
 * @param body 消息体
 * @returns 消息对象，对于不支持的消息对象返回空
 */
export const parseMessageObject = (
  type: IMChatMessage_MessageType,
  body: IMChatMessage["body"],
): MessageObject | undefined => {
  // 0 - 文本消息
  if (type === IMChatMessage_MessageType.TextMessage && body.oneofKind === "textMessage") {
    const { content, translate = "" } = body.textMessage

    return {
      type: "TEXT",
      body: { content, translate },
    }
  }

  // 1 - 图片消息
  if (type === IMChatMessage_MessageType.ImageMessage && body.oneofKind === "imageMessage") {
    const { name: path, size, width, height, iImg: thumbnailPath } = body.imageMessage

    return {
      type: "IMAGE",
      body: { path, size, width, height, thumbnailPath, name: path, iImg: thumbnailPath },
    }
  }

  // 2 - 视频消息
  if (type === IMChatMessage_MessageType.VideoMessage && body.oneofKind === "videoMessage") {
    const { name: path, length: duration, cImg: thumbnailPath, cWidth: width, cHeight: height } = body.videoMessage

    return {
      type: "VIDEO",
      body: { name: path, path, duration, length: duration, thumbnailPath, width, height, cImg: thumbnailPath },
    }
  }

  // 4 音频消息
  if (type === IMChatMessage_MessageType.VoiceMessage && body.oneofKind === "voiceMessage") {
    const { length, name } = body.voiceMessage

    return {
      type: "VOICE",
      body: { length, name },
    }
  }

  // 3 - 位置消息
  if (type === IMChatMessage_MessageType.GEOMessage && body.oneofKind === "geoMessage") {
    const { cImg, name, details, lat, lng, cWidth, cHeight, ext } = body.geoMessage

    return {
      type: "LOCATION",
      body: { cImg, name, details, lat, lng, cWidth, cHeight, ext },
    }
  }

  // 5 - 文件消息
  if (type === IMChatMessage_MessageType.FileMessage && body.oneofKind === "fileMessage") {
    const { path, name, ext, size } = body.fileMessage

    return {
      type: "FILE",
      body: { name, path, ext, size },
    }
  }

  // 6 - CARD 消息
  if (type === IMChatMessage_MessageType.CardMessage && body.oneofKind === "cardMessage") {
    const { ext, headPicUrl, name, nickName, url, userId, userName } = body.cardMessage

    return {
      type: "CARD",
      body: { ext, headPicUrl, name, nickName, url, userId, userName },
    }
  }

  // 8 - 撤回消息
  if (type === IMChatMessage_MessageType.BackMessage && body.oneofKind === "backDelMessage") {
    const { sMsgId: messageId, ext, informUid, informSwitch } = body.backDelMessage

    return {
      type: "RECALL",
      body: { messageId, ext, informUid, informSwitch },
    }
  }

  // 9 - 删除消息
  if (type === IMChatMessage_MessageType.DelMessage && body.oneofKind === "backDelMessage") {
    const { sMsgId: messageId } = body.backDelMessage

    return {
      type: "DELETE",
      body: { messageId },
    }
  }

  // 10 - At 消息
  if (type === IMChatMessage_MessageType.AtMessage && body.oneofKind === "atMessage") {
    if (!body?.atMessage) return

    const { content, atInfo, translate = "" } = body.atMessage
    const atRecord = atInfo?.reduce<AtMessageObject["body"]["atRecord"]>(
      (acc, { uId, uNick }) => ({ ...acc, [uId]: uNick }),
      {},
    )

    return {
      type: "AT",
      body: { content, atRecord, translate },
    }
  }

  // 12 - 表情包
  if (type === IMChatMessage_MessageType.StickersMessage && body.oneofKind === "stickersMessage") {
    if (!body?.stickersMessage) return

    const { name, height, width, thumbImg, img, id, isStickersSet } = body.stickersMessage

    return {
      type: "SRICKERS",
      body: {
        name,
        height,
        width,
        thumbImg,
        isStickersSet,
        img,
        id,
        path: "",
        duration: 0,
        size: 0,
        oneofKind: "stickersMessage",
      },
    }
  }

  // 15 - 删除消息（双向）
  if (type === IMChatMessage_MessageType.BilateralDel && body.oneofKind === "backDelMessage") {
    const { sMsgId: messageId } = body.backDelMessage

    return {
      type: "DELETE",
      body: { messageId },
    }
  }

  // 16 - 群组公告消息
  if (type === IMChatMessage_MessageType.GroupNotice && body.oneofKind === "groupNotice") {
    const { content, transContent, noticeId } = body.groupNotice

    return {
      type: "GROUP_NOTIFICATION",
      body: {
        type: "GROUP",
        event: {
          type: "GROUP_EDIT_ANNOUNCEMENT",
          event: {
            announcement: content,
            noticeId,
            announcementTranslate: transContent,
          },
        },
      },
    }
  }

  // 18 - 转发消息
  if (type === IMChatMessage_MessageType.ForwardMessage && body.oneofKind === "forwardMessage") {
    return {
      type: "FORWARD",
      body: body.forwardMessage,
    }
  }

  // 19 - 系统通知
  if (type === IMChatMessage_MessageType.SystemMessage && body.oneofKind === "systemMessage") {
    const { notice, title, images } = body.systemMessage

    return {
      type: "SYSTEM_NOTIFICATIONS",
      body: { notice, title, images },
    }
  }

  // 20 - 语音通话
  if (type === IMChatMessage_MessageType.NetCallMessage && body.oneofKind === "netCallMessage") {
    return {
      type: "NET_CALL",
      body: body.netCallMessage,
    }
  }

  // 21 游戏表情
  if (type === IMChatMessage_MessageType.GameStickersMessage && body.oneofKind === "gameStickersMessage") {
    return {
      type: "GAME_STICKERS",
      body: body.gameStickersMessage,
    }
  }

  // 22 红包消息
  if (
    session.isShowWallet &&
    type === IMChatMessage_MessageType.RedPacketMessage &&
    body.oneofKind === "redPacketMessage"
  ) {
    return {
      type: "RED_PACKET",
      body: body.redPacketMessage,
    }
  }

  console.warn(`未处理的信息对象 ${type}：${JSON.stringify(body)}`, body)

  return
}
