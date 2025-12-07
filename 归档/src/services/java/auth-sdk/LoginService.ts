import { CheckUserExistsFunctionResponse, EUsernameType } from "~/services/api"
import { BaseService, Client } from "~/services/java/base"
import { session } from "~/session"

/**
 * 刷新 token 的响应
 */
export type AutoTokenResponse = string

/**
 * 用户名登录的响应
 */
export type UsernameResponse = {
  nickname: string
  userName: string
  userSex: number
  token: string
  userUID: number
  avatar: string
  isVoiceNotice: number
  isShakeNotice: number
  isNewMsgNotify: number
}

/**
 * 用户名注册的响应
 */
export type RegisterUsernameResponse = {
  nickname: string
  userName: string
  userSex: number
  token: string
  userUID: number
  avatar: string
  isVoiceNotice: number
  isShakeNotice: number
  isNewMsgNotify: number
}

/**
 * 登录/注册服务
 */
export class LoginService extends BaseService {
  /**
   * 构建登录/注册服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "account")
  }

  /**
   * 刷新 token
   * @link http://114.116.9.52:8101/doc.html#/default/用户注册登录接口/checkUserExistUsingGET
   *
   * @returns 刷新 token 的响应
   */
  async autoToken(): Promise<AutoTokenResponse> {
    return this._client.postJSON<AutoTokenResponse>(`${this._pathPrefix}/v2/autoToken`, {
      token: session.token,
      userUid: session.userId,
    })
  }

  /**
   * 检查用户是否存在 兼容老版本 不加密 不验签
   * @link http://114.116.9.52:8101/doc.html#/default/用户注册登录接口/checkUserExistUsingGET
   *
   * @param userName 用户名
   * @returns 检查用户是否存在的响应
   */
  async checkUserExist(
    account: string,
    loginType: EUsernameType,
    areaCode?: string,
  ): Promise<CheckUserExistsFunctionResponse> {
    return this._client.postJSON<CheckUserExistsFunctionResponse>(`${this._pathPrefix}/checkUser`, {
      loginInfo: account,
      loginType,
      areaCode,
    })
  }

  /**
   * 检查用户是否存在 V2 版 加密 验签
   * @link http://114.116.9.52:8101/doc.html#/default/用户注册登录接口/checkUserExistUsingGET
   *
   * @param userName 用户名
   * @returns 检查用户是否存在的响应
   */
  async checkUserExistV2(
    account: string,
    loginType: EUsernameType,
    areaCode?: string,
  ): Promise<CheckUserExistsFunctionResponse> {
    return this._client.postJSON<CheckUserExistsFunctionResponse>(`${this._pathPrefix}/v2/checkUser`, {
      loginInfo: account,
      loginType,
      areaCode,
    })
  }

  /**
   * 获取加密密钥  兼容老版本 不加密 不验签
   * @link http://114.116.9.52:8101/doc.html#/default/用户注册登录接口/generateEncryptKeyUsingGET
   *
   * @returns 加密密钥的响应
   */
  generateEncryptKey(): Promise<string> {
    return this._client.get<string>(`${this._pathPrefix}/generateEncryptKey`)
  }

  /**
   * 获取加密密钥 V2 版 加密 验签
   * @link http://114.116.9.52:8101/doc.html#/default/用户注册登录接口/generateEncryptKeyUsingGET
   *
   * @returns 加密密钥的响应
   */
  generateEncryptKeyV2() {
    return this._client.get<string>(`${this._pathPrefix}/v2/generateEncryptKey`)
  }

  /**
   * 用户名登录
   * @link http://114.116.9.52:8101/doc.html#/default/用户注册登录接口/loginUserNameUsingPOST
   *
   * @param encryptKey 加密密钥
   * @param userName 用户名
   * @param userPw 密文密码
   * @returns 用户名登录的响应
   */
  async userName(encryptKey: string, userName: string, userPw: string): Promise<UsernameResponse> {
    return this._client.postJSON<UsernameResponse>(`${this._pathPrefix}/userName`, {
      encryptKey,
      userName,
      userPw,
    })
  }

  /**
   * 用户名注册
   * @link http://114.116.9.52:8101/doc.html#/default/用户注册登录接口/registerUserNameUsingPOST
   *
   * @param encryptKey 加密密钥
   * @param userName 用户名
   * @param userPw 密文密码
   * @param nickName 用户昵称
   * @returns 用户名注册的响应
   */
  async registerUserName(
    encryptKey: string,
    userName: string,
    userPw: string,
    nickName: string,
  ): Promise<RegisterUsernameResponse> {
    return this._client.postJSON<RegisterUsernameResponse>(`${this._pathPrefix}/registerUserName`, {
      encryptKey,
      userName,
      userPw,
      nickName,
    })
  }
}
