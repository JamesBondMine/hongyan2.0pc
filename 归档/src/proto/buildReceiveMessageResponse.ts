import { IMMessage, IMMessage_DataType } from "./im_message"
import type { ReceiveMessageResponseObject } from "./types"

/**
 * 构造接收消息响应
 *
 * @param messageId 消息 ID
 * @param responseObject 接收消息响应对象
 * @returns 接收消息响应载荷
 */
export const buildReceiveMessageResponse = (messageId: string, responseObject: ReceiveMessageResponseObject) => {
  const payloadObj: IMMessage = {
    dataType: IMMessage_DataType.IMChatMessageToACK,
    dataBody: {
      oneofKind: "chatMessageToACK",
      chatMessageToACK: {
        msgId: messageId,
        ...responseObject,
      },
    },
  }

  return {
    payload: IMMessage.toBinary(payloadObj),
    payloadObj,
  }
}
