import { buildConversationId, Message } from "~/entities"
import { session } from "~/session"
import { getMessageByIdDB } from "~/StateManager/Init/loadMessage"
import type { EntityId } from "~/utils"
import { logInfo } from "~/utils/logger"
import { logMessage } from "~/websocket/debug"

import { CONVERSATION_TYPE, CONVERSATION_TYPE_LOOKUP } from "./consts"
import { dispatchServerMessageEvents, ServerMessageEventHandlers } from "./dispatchServerMessageEvents"
import { IMMessage, IMMessage_DataType } from "./im_message"
import { parseMessageObject } from "./parseMessageObject"
import type { ReceiveMessageResponseObject, ServerEventHandler } from "./types"
import { NetCallMessageObj, NetCallStatus } from "./types"

/**
 * 认证响应
 */
export type AuthResponse = {
  // 状态码
  code: number
  // 状态信息
  message: string
  // 认证消息 ID
  messageId: string
  // 是否认证成功
  authenticated: boolean
}

/**
 * Ping 响应
 */
export type PingResponse = {
  // Ping 消息 ID
  messageId: string
}

/**
 * 消息响应
 */
export type MessageResponse = {
  // 队列消息 ID
  queueId: EntityId
  // 服务器消息 ID
  messageId: EntityId
  // 服务器收到的消息时间戳
  timestamp: number
}

/**
 * 接收消息请求
 */
export type ReceiveMessageRequest = {
  // 消息体
  message: Message
  // 接收消息响应对象
  responseObject: ReceiveMessageResponseObject
}

/**
 * 服务器事件 handlers，包含了所有的 ServerMessageEventHandlers 属性
 */
export type ServerEventHandlers = {
  // 认证响应事件，当服务器收到认证请求时触发
  onAuthResponse?: ServerEventHandler<AuthResponse>
  // Ping 响应事件，当服务器收到 Ping 请求时触发
  onPingResponse?: ServerEventHandler<PingResponse>
  // 消息响应事件，当服务器收到 SendMessageRequest 或 ReceiveMessageResponse 时触发
  onMessageResponse?: ServerEventHandler<MessageResponse>
  // 接收消息请求事件，当前用户的好友发来新消息时触发
  onReceiveMessageRequest?: ServerEventHandler<ReceiveMessageRequest>
  onReceiveNetCallMessage?: ServerEventHandler<NetCallMessageObj>
} & ServerMessageEventHandlers

/**
 * 分发服务器事件
 *
 * @param handlers 服务器事件 handlers
 * @param payload
 */
export const dispatchServerEvents = async (handlers: ServerEventHandlers, payload: Uint8Array) => {
  const { onAuthResponse, onPingResponse, onReceiveMessageRequest, onMessageResponse, onReceiveNetCallMessage } =
    handlers
  const payloadObject = IMMessage.fromBinary(payload)
  const { dataType: type, dataBody: body } = payloadObject
  logMessage("接", payloadObject)

  // 1 - 认证响应事件
  if (type === IMMessage_DataType.IMAuthMessageAck && body.oneofKind === "authMessageAck") {
    const { code, message, ackMsgId: messageId } = body.authMessageAck

    return (
      onAuthResponse &&
      onAuthResponse({
        authenticated: code === 10000, // 状态码为 10000 时认证成功
        code,
        message,
        messageId,
      })
    )
  }

  // 2 - 接收消息请求事件
  if (type === IMMessage_DataType.IMChatMessage && body.oneofKind === "chatMessage") {
    const {
      msgId,
      from: fromUserId,
      to: toUserId,
      cType: rawType,
      sendTime: timestamp,
      mType: messageType,
      body: messageBody,
      toSource,
    } = body.chatMessage
    // 准备接收消息响应对象
    const { msgId: ackMsgId, sMsgId, from: to, to: from, cType, referenceMsgId, nick, icon } = body.chatMessage

    // 查询会话类型和反序列化消息对象
    let conversationType = CONVERSATION_TYPE_LOOKUP[rawType]

    if (!conversationType) {
      return
    }

    // 构造消息 Entity
    const targetId = toUserId === session.userId ? fromUserId : toUserId
    const conversationId = buildConversationId(conversationType, targetId)

    // 查询本地消息状态
    const localMessage = await getMessageByIdDB(msgId, conversationId)

    // 已处理该消息时，不再进行处理
    if (localMessage) {
      return
    }

    // 反序列化消息对象
    const messageObject = parseMessageObject(messageType, messageBody)

    if (!messageObject) {
      return
    }

    // 处理 zego 消息
    if (messageObject.type === "NET_CALL") {
      onReceiveNetCallMessage?.(messageObject)
      conversationType = messageObject.body.chatType === 1 ? CONVERSATION_TYPE.FRIEND : CONVERSATION_TYPE.GROUP

      if (
        messageObject.body.status === NetCallStatus.ACCEPT ||
        messageObject.body.status === NetCallStatus.WAITING_TO_CONNECT
      ) {
        return
      }
    }

    // 引用消息
    const referenceId = referenceMsgId || undefined
    // 消息的发送者的基本信息
    const senderUserInfo = {
      senderName: nick,
      senderAvatar: icon,
    }
    const responseObject = {
      sessionId: session.connectionSessionId,
      ackMsgId,
      sMsgId,
      from,
      to,
      cType,
      referenceMsgId,
      toSource,
      toChannel: "",
      ...senderUserInfo,
    }
    const message: Message = {
      id: msgId,
      ackMsgId: sMsgId,
      conversationType,
      conversationId,
      fromUserId,
      targetId,
      timestamp,
      referenceId,
      ...messageObject,
      ...senderUserInfo,
    }

    // 打印日志
    logInfo("[收到消息]", message.type, message.type === "TEXT" ? message.body.content : "", {
      from: responseObject.from,
      to: responseObject.to,
      referenceMsgId: responseObject.referenceMsgId,
    })

    return (
      onReceiveMessageRequest &&
      onReceiveMessageRequest({
        message,
        responseObject,
      })
    )
  }

  // 3 - 消息响应事件
  if (type === IMMessage_DataType.IMChatMessageACK && body.oneofKind === "chatMessageAck") {
    const { ackMsgId: queueId, sMsgId: messageId, sendTime: timestamp } = body.chatMessageAck

    if (window.isIgnoreAckMessage) {
      console.log("忽略 ACK 消息")

      return
    }

    return (
      onMessageResponse &&
      onMessageResponse({
        queueId: queueId,
        messageId,
        timestamp,
      })
    )
  }

  if (type === IMMessage_DataType.IMPongMessage && body.oneofKind === "pongMessage") {
    // 6 - Ping 响应事件
    const { msgId: messageId } = body.pongMessage

    return onPingResponse && onPingResponse({ messageId })
  }

  // 8 - 服务器消息事件
  if (type === IMMessage_DataType.IMServerMessage && body.oneofKind === "serverMessage") {
    return dispatchServerMessageEvents(handlers, body.serverMessage)
  }

  console.warn(`未处理的数据包 ${type}：${JSON.stringify(body)}`, body)
}
