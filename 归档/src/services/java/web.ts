import { authClient } from "./clients"

export const getLoginQrCode = async () => {
  return await authClient.web.getLoginQRCode()
}

/**
 * 获取扫描二维码结果
 * @param ewmKey 扫码二维码标识
 */
export const getQrLoginResult = async (ewmKey: string) => {
  return await authClient.web.getQrLoginResult(ewmKey)
}
