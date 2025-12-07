import { BaseService, Client } from "~/services/java/base"

/**
 * 验证码类型
 */
export enum VerificationCodeType {
  Login = 2,
  Register = 1,
}

// 后台验证码类型，与安全相关
// 0：登录；1：手机号注册；2：获取短信登录验证码；3：手机号找回密码
export enum CreateTextVerCodeType {
  Login = 0,
  PhoneRegister = 1,
  PhoneLoginVerCode = 2,
  PhoneForgetPassword = 3,
}

/**
 * 验证码服务
 */
export class VerificationCodeService extends BaseService {
  /**
   * 验证码服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "verification")
  }

  /**
   *  获取验证码 兼容老版本 不加密 不验签
   * @link http://114.116.9.52:8301/doc.html#/zim-auth/验证相关接口/createCodeUsingPOST
   *
   * @param type 验证码类型 1=注册 2=登录
   * @returns 验证码响应
   */
  async createCode(type: number = VerificationCodeType.Login): Promise<string> {
    return this._client.postJSON<string>(`${this._pathPrefix}/createCode`, { type })
  }

  /**
   *  获取验证码 V2 版 加密 验签
   * @link http://114.116.9.52:8301/doc.html#/zim-auth/验证相关接口/createCodeUsingPOST
   *
   * @param type 验证码类型 1=注册 2=登录
   * @returns 验证码响应
   */
  async createCodeV2(type: number = VerificationCodeType.Login): Promise<string> {
    return this._client.postJSON<string>(`${this._pathPrefix}/v2/createCode`, { type })
  }

  /**
   *  校验验证码 兼容老版本 不加密 不验签
   * @link http://114.116.9.52:8301/doc.html#/zim-auth/验证相关接口/checkUserExistUsingPOST
   *
   * @param type 验证码类型 1=注册 2=登录
   * @param code 验证码
   * @returns 校验验证码响应
   */
  async checkVerification(code: string, type: number = VerificationCodeType.Login): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/checkVerification`, { code, type })
  }

  /**
   *  校验验证码 V2 版 加密 验签
   * @link http://114.116.9.52:8301/doc.html#/zim-auth/验证相关接口/checkUserExistUsingPOST
   *
   * @param type 验证码类型 1=注册 2=登录
   * @param code 验证码
   * @returns 校验验证码响应
   */
  async checkVerificationV2(code: string, type: number = VerificationCodeType.Login): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/v2/checkVerification`, { code, type })
  }

  // 登录错误多次-生成验证码
  // loginName - 用户名/手机号;
  async createTextVerCode(loginName: string, type: CreateTextVerCodeType): Promise<string> {
    return this._client.postJSON<string>(`${this._pathPrefix}/createTextVerCode`, { loginName, type })
  }
}
