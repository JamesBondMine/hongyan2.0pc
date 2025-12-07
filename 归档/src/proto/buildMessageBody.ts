import { generateDesensitizedContent } from "~/utils/generateDesensitizedContent"

import type { IMChatMessage } from "./im_message"
import type { MessageObject } from "./types"
import { VideoMessageObject } from "./types"

/**
 * 构建消息体
 *
 * @param message 消息对象
 * @returns 消息体
 */
export const buildMessageBody = (message: MessageObject): IMChatMessage["body"] => {
  const { type, body } = message
  switch (type) {
    // 0 - 文本消息
    case "TEXT": {
      const { content, translate = "" } = body

      return {
        oneofKind: "textMessage",
        textMessage: {
          content: generateDesensitizedContent(content),
          ext: "",
          translate,
        },
      }
    }
    // 1 - 图片消息
    case "IMAGE": {
      const { path, name, size, width, height, iImg } = body
      // 这里加path||name的原因是转发的图片没有 path,只能用name 代替path,而正常的图片又不能使用name(name为最初上传时的文件名), 只能使用path
      const url = path || name

      return {
        oneofKind: "imageMessage",
        imageMessage: {
          name: url,
          size,
          width,
          height,
          ext: "",
          // iImg: thumbnailPath,
          iImg,
        },
      }
    }
    // 2 - 视频消息
    case "VIDEO": {
      // TODO: 未来修改
      const newBody = { ...body } as VideoMessageObject["body"] & {
        length?: number
        cWidth?: number
        cHeight?: number
      }

      return {
        oneofKind: "videoMessage",
        videoMessage: {
          name: newBody.path || newBody.name,
          length: newBody.duration || newBody.length || 0,
          cImg: newBody.cImg || newBody.cImg,
          cWidth: newBody.width || newBody.cWidth || 0,
          cHeight: newBody.height || newBody.cHeight || 0,
          ext: "",
        },
      }
    }

    // 4 - 语音消息
    case "VOICE": {
      const { length, name } = body

      return {
        oneofKind: "voiceMessage",
        voiceMessage: {
          ext: "",
          length,
          name,
        },
      }
    }

    // 3 - 位置消息
    case "LOCATION": {
      const { cImg, name, details, lat, lng, cWidth, cHeight, ext } = body

      return {
        oneofKind: "geoMessage",
        geoMessage: {
          cImg,
          name,
          details,
          lat,
          lng,
          cWidth,
          cHeight,
          ext,
        },
      }
    }
    // 5 - 文件消息
    case "FILE": {
      const { ext, name, size, path = "" } = body

      return {
        oneofKind: "fileMessage",
        fileMessage: {
          size, // 文件大小
          name, // 文件名称
          ext, // 扩展字段
          path, // 文件path
          type: "", // 文件类型
        },
      }
    }
    // 当前消息是为了兼容移动端ios 多选转发at消息时的报错问题
    case "AT_TO_TEXT": {
      const { content, translate = "" } = body

      return {
        oneofKind: "textMessage",
        textMessage: {
          content: generateDesensitizedContent(content),
          ext: "",
          translate,
        },
      }
    }
    // 10 - At 消息
    case "AT": {
      const { content, atRecord, translate = "" } = body
      let tempContent = generateDesensitizedContent(content)
      let tempTranslate = translate

      const atInfo = Object.entries(atRecord).map(([uId, uNick]) => ({ uId, uNick }))
      atInfo.forEach((info) => {
        const { uNick, uId } = info
        tempContent = tempContent.replaceAll(`@${uNick}`, `\v${uId}\v`)
        tempTranslate = tempTranslate.replaceAll(`@${uNick}`, `\v${uId}\v`)
      })

      return {
        oneofKind: "atMessage",
        atMessage: {
          content: tempContent,
          atInfo,
          ext: "",
          translate: tempTranslate,
        },
      }
    }
    // 6 - CARD 消息
    case "CARD": {
      return {
        oneofKind: "cardMessage",
        cardMessage: body,
      }
    }
    // 12 - 表情包
    case "SRICKERS": {
      const { name, size, img, id, thumbImg } = body

      // 图片宽高固定102
      return {
        oneofKind: "stickersMessage",
        stickersMessage: {
          name,
          size,
          width: 102,
          height: 102,
          ext: "",
          img,
          id,
          thumbImg,
          isStickersSet: body.is_stickers_set || body.isStickersSet || false,
        },
      }
    }

    case "GAME_STICKERS": {
      const { type, result, ext = "" } = body

      return {
        oneofKind: "gameStickersMessage",
        gameStickersMessage: {
          type,
          result,
          ext,
        },
      }
    }

    case "FORWARD": {
      return {
        oneofKind: "forwardMessage",
        forwardMessage: body,
      }
    }
    // case
    default:
      throw new Error(`未知的消息类型: ${type}`)
  }
}
