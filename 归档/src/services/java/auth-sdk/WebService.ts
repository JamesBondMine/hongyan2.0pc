import { LoginResponse } from "~/services/api"
import { BaseService, Client } from "~/services/java/base"

export type LoginQRCodeResponse = {
  code: string
  ewm: string
}

export enum LoginByScanStatus {
  WAITING_SCANNING = 0, //等待扫码
  WAITING_CONFIRM = 1, //等待确认
  CONFIRM_LOGIN = 2, //确认登录
  CANCEL_LOGIN = 3, //取消登录
  TIMEOUT = 4, //过期超时
}

export type QrLoginResultResponse = {
  nickName?: string
  status: LoginByScanStatus
  userAvatar?: string
  userInfoVo?: LoginResponse
  userUid?: string
}

/**
 * web 服务
 */
export class WebService extends BaseService {
  /**
   * 鉴权服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "web")
  }

  // 获取二维码（用于登录）
  async getLoginQRCode() {
    return this._client.postJSON<LoginQRCodeResponse>(`${this._pathPrefix}/login/webLoginEwm`)
  }

  /**
   * 获取扫描结果
   */
  async getQrLoginResult(ewmKey: string) {
    return this._client.postJSON<QrLoginResultResponse>(`${this._pathPrefix}/login/scanEwmLoginData`, { ewmKey })
  }
}
