import { cloneDeep } from "lodash"

import { AtMessageRecordTypeItem, Message } from "~/entities"
import { IMChatMessage_MessageType } from "~/proto/im_message"
import { session } from "~/session"

type NormalTypeFromServer = Record<string, number | string | boolean | object | any>
/**
 * 转换来自接口的forward body
 */
export const generateForwardBody = (body: NormalTypeFromServer) => {
  const tempBody = cloneDeep(body)
  const { messageList } = tempBody

  return {
    ...tempBody,
    messageList: generateMessageList(messageList),
  }
}
export const generateGroupNoticeBody = (body: NormalTypeFromServer) => {
  const tempBody = cloneDeep(body)

  return {
    type: "GROUP",
    event: {
      type: "GROUP_EDIT_ANNOUNCEMENT",
      event: {
        announcement: tempBody.content,
        noticeId: tempBody.noticeId,
        announcementTranslate: tempBody.transContent,
      },
    },
  }
}

export const generateMessageList = (messageList: NormalTypeFromServer[]): NormalTypeFromServer[] =>
  messageList.map((item: NormalTypeFromServer) => generateTypedMessage(generateNewKeyValues(item)))
export const generateTypedMessage = (item: NormalTypeFromServer) => {
  const mType = item.mType

  const tempObj = cloneDeep(item)
  switch (mType) {
    case IMChatMessage_MessageType.ForwardMessage:
      return {
        ...tempObj,
        body: {
          oneofKind: "forwardMessage",
          forwardMessage: {
            ...tempObj.body,
            messageList: generateMessageList(tempObj.body.messageList),
          },
        },
      }
    case IMChatMessage_MessageType.TextMessage:
      return {
        ...tempObj,
        body: {
          textMessage: tempObj.body,
          oneofKind: "textMessage",
        },
      }
    case IMChatMessage_MessageType.AtMessage:
      return {
        ...tempObj,
        body: {
          atMessage: tempObj.body,
          oneofKind: "atMessage",
        },
      }
    case IMChatMessage_MessageType.VoiceMessage:
      return {
        ...tempObj,
        body: {
          voiceMessage: tempObj.body,
          oneofKind: "voiceMessage",
        },
      }
    case IMChatMessage_MessageType.FileMessage:
      return {
        ...tempObj,
        body: {
          fileMessage: tempObj.body,
          oneofKind: "fileMessage",
        },
      }
    case IMChatMessage_MessageType.CardMessage:
      return {
        ...tempObj,
        body: {
          cardMessage: tempObj.body,
          oneofKind: "cardMessage",
        },
      }
    case IMChatMessage_MessageType.VideoMessage:
      return {
        ...tempObj,
        body: {
          videoMessage: tempObj.body,
          oneofKind: "videoMessage",
        },
      }
    case IMChatMessage_MessageType.ImageMessage:
      return {
        ...tempObj,
        body: {
          imageMessage: tempObj.body,
          oneofKind: "imageMessage",
        },
      }
    case IMChatMessage_MessageType.GEOMessage:
      return {
        ...tempObj,
        body: {
          geoMessage: tempObj.body,
          oneofKind: "geoMessage",
        },
      }
    case IMChatMessage_MessageType.StickersMessage:
      return {
        ...tempObj,
        body: {
          stickersMessage: tempObj.body,
          oneofKind: "stickersMessage",
        },
      }
    default:
      return tempObj
  }
}

export const generateNewKeyValues = (obj: NormalTypeFromServer) => {
  const originMapList = Object.entries(obj)
  const tempMap: Record<string, number | string | boolean | object> = {}
  originMapList.forEach(([originKey, originValue]) => {
    const newKey = originKey.split("_")[0]

    if (originValue instanceof Array) {
      tempMap[newKey] = originValue.map((item) => generateNewKeyValues(item))
    } else if (originValue instanceof Object) {
      tempMap[newKey] = generateNewKeyValues(originValue)
    } else {
      tempMap[newKey] = originValue
    }
  })

  return tempMap
}

export const generateAtRecordFromAtInfo = (atInfo: AtMessageRecordTypeItem[]) =>
  atInfo?.reduce((acc, { uId, uNick }) => ({ ...acc, [uId]: uNick }), {})

export const generateATBody = (body: { atInfo: AtMessageRecordTypeItem[]; content: string; translate: string }) => {
  if (!body) return null

  const { atInfo, content, translate = "" } = body

  return {
    atRecord: generateAtRecordFromAtInfo(atInfo), // 不需要重复过滤 emoji 文本
    // content: replaceEmojiMark(content),
    // translate: replaceEmojiMark(translate),
    content,
    translate,
  }
}

export const generateTextBody = (body: { content: string; translate: string }) => {
  if (!body) return null

  const { content, translate = "" } = body

  return {
    // 不需要重复过滤 emoji 文本
    // content: replaceEmojiMark(content),
    // translate: replaceEmojiMark(translate),
    content,
    translate,
  }
}
// 撤回消息
export const generateBackBody = (body: { sMsgId: string; ext: string; informUid: string[]; informSwitch: 0 | 1 }) => {
  if (!body) return null

  const { sMsgId: messageId, ext = "", informUid, informSwitch } = body

  return { messageId, ext, informSwitch, informUid: informUid || [] }
}

export const messageSortFn = (a: Message, b: Message) => {
  return (a?.timestamp || 0) - (b?.timestamp || 0)
}

/**
 * 消息是否可见  受“关闭群提示”开关控制的群提示有：
 * a.进群通知（XXX邀请XXX进群，扫码入群）
 * b.退群通知（主动退群，被移除）
 * c.转让群主
 * d.设置群管理员
 * e.群主/管理撤回群成员消息
 *
 * 可见逻辑
 * a.“关闭群提示”未开启是所有人可见
 * b.自己在可见操作人列表内
 *
 * 不可见逻辑
 * a.后台群通知 informSwitch 为 2 关闭时，全部不可见
 */
export const getMessageVisible = (informUid?: string[], informSwitch?: number) => {
  // 后台消息通知关闭时，不显示撤回消息
  if (informSwitch === 2 || informSwitch === undefined || informUid === undefined) return false

  return informSwitch === 0 || !informUid.length || informUid.includes(session.userId)
}
