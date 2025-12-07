import { omitBy } from "lodash"
import Storage from "store"

import { OssStorage, SystemConfigEnum } from "~/constant"
import {
  AccountCloseResponse,
  ApplyUnbanResponse,
  ApplyUnbanType,
  EVerificationCodeType,
  LoginResponse,
  TAccountClose,
  TLogin,
  TRegister,
  TResetPassword,
  TSendVerificationCode,
  TVerificationCode,
} from "~/services/api"
import { BaseService, Client } from "~/services/java/base"

// 根据后台权限控制, 判断接口 请求头是否增加特殊字段
export function addSpecialHeaders() {
  const { numberAccount, cnSmsSendCode } = Storage.get(OssStorage.HTTP_NETWORK).data || {}
  const isIndependent = Storage.get(SystemConfigEnum.ENV_TYPE) === "independent"

  if (!isIndependent) return {}

  const addHeaders: Record<string, string> = {}

  if (numberAccount === "true" || cnSmsSendCode === "true") {
    addHeaders["X-API-Version"] = "2.4.0"
  }

  return addHeaders
}

/**
 * 鉴权服务
 */
export class AccountService extends BaseService {
  /**
   * 鉴权服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "account")
  }

  /**
   * 发送验证码 不加密 不验签
   * @param {TSendVerificationCode} params - 发送验证码的参数
   *
   * @returns {Promise<boolean>} 是否成功发送验证码
   */
  async sendVerificationCode({
    loginType,
    loginInfo,
    areaCode,
    verificationCodeType,
    code,
  }: TSendVerificationCode): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/sendVerificationCode`, {
      loginType,
      loginInfo,
      areaCode,
      type: verificationCodeType,
      code,
    })
  }

  /**
   * 发送验证码 V2 版 加密 验签
   * @param {TSendVerificationCode} params - 发送验证码的参数
   *
   * @returns {Promise<boolean>} 是否成功发送验证码
   */
  async sendVerificationCodeV2({
    loginType,
    loginInfo,
    areaCode,
    verificationCodeType,
    code,
  }: TSendVerificationCode): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/v2/sendVerificationCode`, {
      loginType,
      loginInfo,
      areaCode,
      type: verificationCodeType,
      code,
    })
  }

  /**
   * 发送验证码 V3 版 腾讯云验证码
   * @param {TSendVerificationCode} params - 发送验证码的参数
   *
   * @returns {Promise<boolean>} 是否成功发送验证码
   */
  async sendVerificationCodeV3({
    loginType,
    loginInfo,
    areaCode,
    verificationCodeType,
    ticket,
    randstr,
    captchaVerifyParam,
  }: TSendVerificationCode): Promise<boolean> {
    return this._client.postJSON<boolean>(
      `${this._pathPrefix}/v3/sendVerificationCode`,
      omitBy(
        {
          loginType,
          loginInfo,
          areaCode,
          type: verificationCodeType,
          ticket,
          randstr,
          captchaVerifyParam,
        },
        (value) => !value,
      ),
    )
  }

  // 校验验证码 兼容老版本 不加密 不验签
  async verificationCode({ loginType, loginInfo, code, type }: TVerificationCode): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/verificationCode`, {
      loginType,
      loginInfo,
      code,
      type,
    })
  }

  // 校验验证码 V2 版 加密 验签
  async verificationCodeV2({ loginType, loginInfo, code, type }: TVerificationCode): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/v2/verificationCode`, {
      loginType,
      loginInfo,
      code,
      type,
    })
  }

  // 登录 兼容老版本 不加密 不验签
  async login({
    verificationCodeType,
    loginType,
    loginInfo,
    areaCode,
    code,
    encryptKey,
    password,
    loginFailVerifyCode,
  }: TLogin): Promise<LoginResponse> {
    const addHeaders: Record<string, string> = addSpecialHeaders()

    return this._client.postJSON<LoginResponse>(
      `${this._pathPrefix}/login`,
      {
        type: verificationCodeType,
        loginType,
        loginInfo,
        areaCode,
        code,
        encryptKey,
        userPw: password,
        loginFailVerifyCode,
      },
      undefined,
      addHeaders,
    )
  }

  // 登录 V2 版 加密 验签
  async loginV2({
    verificationCodeType,
    loginType,
    loginInfo,
    areaCode,
    code,
    encryptKey,
    password,
    loginFailVerifyCode,
  }: TLogin): Promise<LoginResponse> {
    const addHeaders: Record<string, string> = addSpecialHeaders()

    return this._client.postJSON<LoginResponse>(
      `${this._pathPrefix}/v2/login`,
      {
        type: verificationCodeType,
        loginType,
        loginInfo,
        areaCode,
        code,
        encryptKey,
        userPw: password,
        loginFailVerifyCode,
      },
      undefined,
      addHeaders,
    )
  }

  // 登录 V3 版 - 腾讯云阿里云验证码
  async loginV3({
    verificationCodeType,
    loginType,
    loginInfo,
    areaCode,
    code,
    encryptKey,
    password,
    ticket,
    randstr,
    captchaVerifyParam,
  }: TLogin): Promise<LoginResponse> {
    const addHeaders: Record<string, string> = addSpecialHeaders()

    return this._client.postJSON<LoginResponse>(
      `${this._pathPrefix}/v3/login`,
      omitBy(
        {
          type: verificationCodeType,
          loginType,
          loginInfo,
          areaCode,
          code,
          encryptKey,
          userPw: password,
          ticket,
          randstr,
          captchaVerifyParam,
        },
        (value) => !value,
      ),
      undefined,
      addHeaders,
    )
  }

  // 登录 V4 版 - 基于 V2 版增加了设备安全码登录
  loginV4({
    areaCode,
    code,
    encryptKey,
    loginInfo,
    loginType,
    verificationCodeType,
    password,
    loginFailVerifyCode,
  }: TLogin): Promise<LoginResponse> {
    const addHeaders: Record<string, string> = addSpecialHeaders()

    return this._client.postJSON<LoginResponse>(
      `${this._pathPrefix}/v4/login`,
      {
        areaCode,
        code,
        encryptKey,
        loginInfo,
        loginType,
        type: verificationCodeType,
        userPw: password,
        loginFailVerifyCode,
      },
      undefined,
      addHeaders,
    )
  }

  // 登录 V5 版 - 基于 V3 版增加了设备安全码登录
  loginV5({
    areaCode,
    captchaVerifyParam,
    code,
    encryptKey,
    loginInfo,
    loginType,
    randstr,
    ticket,
    verificationCodeType,
    password,
  }: TLogin): Promise<LoginResponse> {
    const addHeaders: Record<string, string> = addSpecialHeaders()

    return this._client.postJSON<LoginResponse>(
      `${this._pathPrefix}/v5/login`,
      omitBy(
        {
          areaCode,
          captchaVerifyParam,
          code,
          encryptKey,
          loginInfo,
          loginType,
          randstr,
          ticket,
          type: verificationCodeType,
          userPw: password,
        },
        (value) => !value,
      ),
      undefined,
      addHeaders,
    )
  }

  // 检测密码是否为弱密码
  async checkPassword(params: { userUid: string; encryptKey: string; password?: string }) {
    return this._client.postJSON<{
      isWeakPassword: boolean
      type: "WEAK_PASSWORD" | "PASSWORD_EQ_ACCOUNT"
      roleConfigMap: { forced_password_reset: boolean }
    }>(`${this._pathPrefix}/checkPassword`, params)
  }

  async register({ encryptKey, password: userPw, loginType, loginInfo, areaCode, code, inviteCode }: TRegister) {
    const addHeaders: Record<string, string> = addSpecialHeaders()

    return this._client.postJSON<LoginResponse>(
      `${this._pathPrefix}/v2/register`,
      {
        type: EVerificationCodeType.REGISTRATION,
        encryptKey,
        userPw,
        loginType,
        loginInfo,
        areaCode,
        inviteCode,
        code,
      },
      undefined,
      addHeaders,
    )
  }

  async accountClose({ password: userPw, loginType, loginInfo, encryptKey }: TAccountClose) {
    return this._client.postJSON<AccountCloseResponse>(`${this._pathPrefix}/accountClose`, {
      userPw,
      encryptKey,
      loginType,
      loginInfo,
    })
  }

  async resetPassword({ type, password, encryptKey, loginInfo, loginType, areaCode, code }: TResetPassword) {
    return this._client.postJSON<AccountCloseResponse>(`${this._pathPrefix}/resetPassword`, {
      userPw: password,
      type,
      encryptKey,
      loginInfo,
      loginType,
      areaCode,
      code,
    })
  }

  // 解封账号
  async applyUnban({ banType, code }: ApplyUnbanType) {
    return this._client.postJSON<ApplyUnbanResponse>(`${this._pathPrefix}/applyUnban`, {
      banType,
      code,
    })
  }

  // 安全码登录验证
  securityCodeLogin(params: { scKey: string; encryptKey: string; securityCode: string }) {
    return this._client.postJSON<LoginResponse>(`${this._pathPrefix}/securityCodeLogin`, params)
  }
}
