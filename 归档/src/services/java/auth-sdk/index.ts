import { Client } from "~/services/java/base"
import { interceptorsRequest, interceptorsResponse } from "~/utils"

import { AccountService } from "./AccountService"
import { AuthService } from "./AuthService"
import { LoginService } from "./LoginService"
import { UserService } from "./UserServices"
import { VerificationCodeService } from "./VerificationCodeService"
import { WebService } from "./WebService"

/**
 * 账户服务客户端
 *
 * @link http://114.116.9.52:8101/doc.html
 */
export class AuthClient {
  /**
   * 登录服务
   */
  public readonly login: LoginService

  /**
   * 校验密码是否一致
   */
  public readonly auth: AuthService

  /**
   * 验证码相关
   */
  public readonly verificationCode: VerificationCodeService

  /**
   * 账号相关
   */
  public readonly account: AccountService
  public readonly web: WebService

  /**
   * 用户相关
   */
  public readonly user: UserService

  /**
   * 请求客户端
   */
  private readonly _client: Client

  /**
   * 构建账户服务客户端
   *
   * @param baseURL 地址前缀
   */
  constructor(baseURL: string) {
    this._client = new Client(baseURL, interceptorsResponse, interceptorsRequest)
    this.login = new LoginService(this._client)
    this.auth = new AuthService(this._client)
    this.verificationCode = new VerificationCodeService(this._client)
    this.account = new AccountService(this._client)
    this.web = new WebService(this._client)
    this.user = new UserService(this._client)
  }
}
