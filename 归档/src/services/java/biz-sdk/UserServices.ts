import { UserRoleAllConfig } from "~/entities"
import { BaseService, Client } from "~/services/java/base"
import { session } from "~/session"

/**
 * 获取用户信息的响应
 */
export type UserInfoResponse = {
  avatar: string
  nickname: string
  nicknamePinyin?: string
  userBackgroundFile: string
  userMail: string
  userName: string
  userSex: number
  userType: number
  userUid: string
  // 用户所属角色
  roleId?: number
  roleName?: string
  roleNameEn?: string
  showOfflineStatus?: number
  // 是否设置安全码
  hasSecurityCode?: boolean
}

/**
 * 更新用户昵称的响应
 */
export type UpdateNicknameResponse = boolean

/**
 * 更新用户头像的响应
 */
export type UpdateAvatarResponse = boolean

/**
 * 用户服务
 */
export class UserService extends BaseService {
  /**
   * 构建用户服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "user")
  }

  /**
   * 获取用户信息
   * @link http://114.116.9.52:8301/doc.html#/default/用户操作类接口/userInfoUsingPOST
   *
   * @param userUid 用户 ID
   * @returns 获取用户信息的响应
   */
  async userInfo(userUid: string): Promise<UserInfoResponse> {
    return this._client.postJSON<UserInfoResponse>(`${this._pathPrefix}/userInfo`, { userUid })
  }

  /**
   * 获取用户信息
   * @link http://114.116.9.52:8301/doc.html#/default/用户操作类接口/userInfoUsingPOST
   *
   * @param userUid 用户 ID
   * @returns 获取用户信息的响应
   */
  async setShowOffLineStatus(userUid: string): Promise<UserInfoResponse> {
    return this._client.postJSON<UserInfoResponse>(`${this._pathPrefix}/setShowOffLineStatus`, { userUid })
  }

  /**
   * 更新用户昵称
   * @link http://114.116.9.52:8301/doc.html#/default/用户操作类接口/updateNicknameUsingPOST
   *
   * @param nickname 昵称
   */
  async updateNickname(nickname: string): Promise<UpdateNicknameResponse> {
    return this._client.postJSON<UpdateNicknameResponse>(`${this._pathPrefix}/updateNickname`, {
      nickname,
      userUid: session.userId,
    })
  }

  /**
   * 更新用户头像
   * @link http://114.116.9.52:8301/doc.html#/default/用户操作类接口/updateNicknameUsingPOST
   *
   * @param avatar 用户头像地址
   */
  async updateAvatar(avatar: string): Promise<UpdateAvatarResponse> {
    return this._client.postJSON<UpdateAvatarResponse>(`${this._pathPrefix}/updateAvatar`, {
      avatar,
      userUid: session.userId,
    })
  }

  /**
   * 获取用户角色权限
   * @link http://120.46.129.18:8201/doc.html#/default/%E7%94%A8%E6%88%B7%E6%93%8D%E4%BD%9C%E7%B1%BB%E6%8E%A5%E5%8F%A3/getUserRoleAuthorityListUsingPOST
   *
   */
  getCurrentUserRoleConfig() {
    return this._client.postJSON<UserRoleAllConfig>(`${this._pathPrefix}/getUserRoleAuthorityList`, {
      userUid: session.userId,
    })
  }
}
