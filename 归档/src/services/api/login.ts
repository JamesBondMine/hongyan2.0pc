import { EntityId } from "~/utils"

import { EUsernameType, EVerificationCodeType, TLogin, TSendVerificationCode, TVerificationCode } from "./account"

/**
 * 检查用户是否存在的函数
 *
 * @param {string} account - 用户名参数
 * @param {EUsernameType} loginType - 登录方式
 * @param {string} areaCode - 国家区号
 * @returns {Promise<boolean>} - 用户是否存在
 */
export type CheckUserExistsFunctionResponse = {
  userExit: boolean
  pwdExit: boolean
}
export type CheckUserExistsFunction = (
  account: string,
  loginType: EUsernameType,
  areaCode: string,
) => Promise<CheckUserExistsFunctionResponse>

/**
 * 用户名登录的函数
 *
 * @param {string} username - 用户名
 * @param {string} password - 密码
 * @returns {Promise<string>} - 获取到的用户令牌
 */
export type UsernameSignInFunction = (username: string, password: string) => Promise<string>

/**
 * 用户名注册的函数
 *
 * @param {string} username - 用户名
 * @param {string} password - 密码
 * @param {string} nickname - 昵称
 * @returns {Promise<string>} - 获取到的用户令牌
 */
export type UsernameSignUpFunction = (username: string, password: string, nickname: string) => Promise<string>

/**
 * 发送验证码的函数
 *
 * @param {TSendVerificationCode} options - 发送验证码的参数
 * @returns {Promise<boolean>} - 发送验证码是否成功
 */
export type AccountSendVerificationCodeFunction = (options: TSendVerificationCode) => Promise<boolean>

/**
 * 验证验证码的函数
 *
 * @param {TVerificationCode} options - 验证验证码的参数
 * @returns {Promise<boolean>} - 验证验证码是否成功
 */
export type TVerificationCodeFunction = (options: TVerificationCode) => Promise<boolean>

/**
 * 用户注册的参数类型
 */
export type TRegister = {
  loginInfo: string // 登录账号信息
  loginType: EUsernameType // 登录类型,1是用户名，2是邮箱，3是手机号
  areaCode?: string
  encryptKey: string
  password: string
  nickName?: string
  code?: string
  inviteCode?: string
}

/**
 * 登录返回的数据类型
 */
export type LoginResponse = {
  avatar: string
  isNewMsgNotify: number
  isShakeNotice: number
  isVoiceNotice: number
  nickname: string
  token: string
  userName: string
  userSex: number
  userUID: EntityId
  // 用户所属角色
  roleName?: string
  roleNameEn?: string
}

/**
 * 登录的函数
 *
 * @param {TLogin} options - 登录的参数
 * @returns {Promise<LoginResponse>} - 登录返回的数据
 */
export type LoginFunction = (options: TLogin) => Promise<LoginResponse>

/**
 * 关闭账号的参数类型
 */
export type TAccountClose = {
  loginType: EUsernameType // 登录类型,1是用户名，2是邮箱，3是手机号
  loginInfo: string // 登录账号信息
  encryptKey: string
  password: string
}

/**
 * 关闭账号返回的数据类型
 */
export type AccountCloseResponse = boolean

/**
 * 重置密码的参数类型
 */
export type TResetPassword = {
  type: EVerificationCodeType
  password: string
  encryptKey: string
  loginInfo: string
  loginType: EUsernameType
  areaCode?: string
  code: string
}

/**
 * 重置密码返回的数据类型
 */
export type AccountResetPasswordResponse = boolean

/**
 * 申请解封的参数类型
 */
export type ApplyUnbanType = {
  banType: number
  code: string
}

/**
 * 申请解封的数据类型
 */
export type ApplyUnbanResponse = boolean
