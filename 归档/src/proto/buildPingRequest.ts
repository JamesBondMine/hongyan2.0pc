import { session } from "~/session"

import { IMMessage, IMMessage_DataType } from "./im_message"

/**
 * 构建 Ping 请求
 *
 * @param messageId 消息 ID
 * @returns Ping 请求载荷
 */
export const buildPingRequest = (messageId: string) => {
  const payloadObject: IMMessage = {
    dataType: IMMessage_DataType.IMPingMessage,
    dataBody: {
      oneofKind: "pingMessage",
      pingMessage: {
        msgId: messageId,
        userId: session.userId,
      },
    },
  }

  return {
    payload: IMMessage.toBinary(payloadObject),
    payloadObject,
  }
}
