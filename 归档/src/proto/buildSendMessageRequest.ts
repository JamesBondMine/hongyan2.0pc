import { session } from "~/session"
import type { EntityId } from "~/utils"
import { NormalMessageObject } from "~/utils/types"

import { buildMessageBody } from "./buildMessageBody"
import { CONVERSATION_TYPE, CONVERSATION_TYPE_MAPPING, MESSAGE_TYPE_MAPPING } from "./consts"
import { HaveReadMessage, IMChatMessage, IMChatMessage_MessageType, IMMessage, IMMessage_DataType } from "./im_message"

export type ChatMessageType = {
  dataType: IMMessage_DataType.IMChatMessage
  // dataBody: IMChatMessage
  dataBody: {
    oneofKind: "chatMessage"
    chatMessage: IMChatMessage
  }
}

/**
 * 构造发送消息请求
 *
 * @param queueId 队列 ID
 * @param type 会话类型
 * @param targetId 目标 ID
 * @param messageObject 消息对象
 * @param referenceId 引用消息 ID
 * @param nick
 * @param icon
 * @returns 发送消息请求载荷
 */
export const buildSendMessageRequest = (
  queueId: EntityId,
  type: CONVERSATION_TYPE,
  targetId: EntityId,
  messageObject: NormalMessageObject,
  referenceId?: EntityId,
  nick = session.nickname || session.username,
  icon = session.avatar,
) => {
  const message: IMMessage = buildSendMessageWithoutBinary({
    queueId,
    type,
    targetId,
    messageObject,
    referenceId,
    nick,
    icon,
  })

  return {
    payload: IMMessage.toBinary(message),
    payloadObj: message,
  }
}

export const buildSendMessageWithoutBinary = ({
  queueId,
  type,
  targetId,
  messageObject,
  referenceId,
  nick = session.nickname || session.username,
  icon = session.avatar,
  from = session.userId,
  index = 0,
}: {
  queueId: EntityId
  type: CONVERSATION_TYPE
  targetId: EntityId
  messageObject: NormalMessageObject
  referenceId?: EntityId
  nick?: string
  icon?: string
  from?: EntityId
  index?: number
}): ChatMessageType => {
  const body = buildMessageBody(messageObject) as IMChatMessage["body"]
  const time = new Date().getTime() + Number(localStorage.getItem("DifferenceTime") as string)

  return {
    dataType: IMMessage_DataType.IMChatMessage,
    dataBody: {
      oneofKind: "chatMessage",
      chatMessage: {
        sessionId: session.connectionSessionId,
        msgId: String(queueId),
        from: `${from}` || session.userId,
        to: String(targetId),
        nick, // 发送方昵称
        icon, // 发送方头像
        cType: CONVERSATION_TYPE_MAPPING[type],
        mType: MESSAGE_TYPE_MAPPING[messageObject.type] as IMChatMessage_MessageType,
        isAck: true,
        isEncry: false,
        snapchat: 0,
        sendTime: Number(time) + Number(index),
        sMsgId: "",
        toSource: "",
        toUid: "",
        referenceMsgId: !referenceId ? "" : String(referenceId),
        body,
        deviceType: session.deviceType,
        deviceUuid: session.deviceUuid,
        toChannel: "",
        isGrouphair: false,
      },
    },
  }
}

// 发送已读，body  sMsgId sMsg_id+"_"+消息发送者id+"_"+客户端消息id
export function buildSendReadMessageWithoutBinary(readMessages: {
  body: HaveReadMessage
  type: CONVERSATION_TYPE
  from: string
  to: string
}) {
  const sendMessage: IMMessage = {
    dataType: IMMessage_DataType.IMChatMessage,
    dataBody: {
      oneofKind: "chatMessage",
      chatMessage: {
        cType: CONVERSATION_TYPE_MAPPING[readMessages.type],
        from: readMessages.from,
        to: readMessages.to, // 只在群消息时，发送群id
        mType: IMChatMessage_MessageType.HaveReadMessage,
        body: {
          oneofKind: "haveReadMessage",
          haveReadMessage: readMessages.body,
        },
        // 以下字段后端不需要
        msgId: "",
        sMsgId: "",
        nick: "",
        icon: "",
        toSource: "",
        toUid: "",
        referenceMsgId: "",
        deviceType: "",
        deviceUuid: "",
        sessionId: "",
        isAck: true,
        isEncry: true,
        snapchat: 0,
        sendTime: new Date().getTime(),
        toChannel: "",
        isGrouphair: false,
      },
    },
  }

  return {
    payload: IMMessage.toBinary(sendMessage),
    payloadObj: sendMessage,
  }
}
