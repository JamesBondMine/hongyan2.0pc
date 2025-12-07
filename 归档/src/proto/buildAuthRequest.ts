import { session } from "~/session"
import { getFullAppVersion } from "~/utils/common"

import { IMMessage, IMMessage_DataType } from "./im_message"

/**
 * 构建认证请求
 *
 * @param messageId 消息 ID
 * @returns 认证请求载荷
 */
export const buildAuthRequest = (messageId: string) => {
  // TODO: 使用真实的外网 IP，向后端确认其作用
  const loginIp = session.publicIp

  const payloadObj: IMMessage = {
    dataType: IMMessage_DataType.IMAuthMessage,
    dataBody: {
      oneofKind: "authMessage",
      authMessage: {
        msgId: messageId,
        userId: session.userId,
        token: session.token,
        // loginIp,
        loginIp: "",
        deviceType: session.deviceType,
        deviceUuid: session.deviceUuid,
        orgName: session.orgName,
        platform: session.platform,
        versionNumber: getFullAppVersion(),
      },
    },
  }

  return {
    payloadObj,
    payload: IMMessage.toBinary(payloadObj),
  }
}
