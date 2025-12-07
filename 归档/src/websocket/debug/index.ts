import { format } from "date-fns"

import { IMMessage, IMMessage_DataType } from "~/proto/im_message"
import { logInfo } from "~/utils/logger"

const { IMAuthMessage, IMAuthMessageAck, IMPingMessage, IMPongMessage } = IMMessage_DataType
const SKIP_DATA_TYPES = new Set([IMAuthMessage, IMAuthMessageAck, IMPingMessage, IMPongMessage])

export type MessageDirection = "接" | "发"
export const logMessage = (direction: MessageDirection, payloadObject: IMMessage) => {
  if (SKIP_DATA_TYPES.has(payloadObject.dataType)) {
    return
  }

  logInfo("[发送消息]", JSON.stringify(payloadObject))
  console.log(direction, payloadObject, format(new Date(), "yyyy-MM-dd HH:mm:ss"))
}
