import { IMMessage } from "~/proto/im_message"

/**
 * 发送消息函数
 *
 * @param payload 消息载荷
 * @param skipAuthenticate 跳过认证
 */
export type SendMessageFunction = (payload: Uint8Array, payloadObj: IMMessage, skipAuthenticate?: boolean) => void
