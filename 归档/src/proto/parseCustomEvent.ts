import { IMServerMessage, IMServerMessage_ServerMsgType } from "./im_message"
import type { ChatCall, CustomEvent, GroupCall, PhoneCall } from "./types"

/**
 * 反序列化自定义事件
 *
 * @param serverMessage 反序列化后的服务器消息
 */
export const parseCustomEvent = (serverMessage: IMServerMessage): CustomEvent | undefined => {
  const { sMsgType: type, messageBody: body } = serverMessage

  // 2 - 同步群聊
  if (type === IMServerMessage_ServerMsgType.CustomEvent && body.oneofKind === "customEvent") {
    const { type, content } = body.customEvent

    if (type === 101) {
      const phoneCall = JSON.parse(content) as PhoneCall

      return {
        type: "CUSTOM_PHONE_CALL",
        event: phoneCall,
      }
    } else if (type === 102) {
      const groupCall = JSON.parse(content) as GroupCall

      return {
        type: "CUSTOM_GROUP_CALL",
        event: groupCall,
      }
    } else if (type === 103) {
      const chatCall = JSON.parse(content) as ChatCall

      return {
        type: "CUSTOM_CHAT_CALL",
        event: chatCall,
      }
    }
  }

  return
}
