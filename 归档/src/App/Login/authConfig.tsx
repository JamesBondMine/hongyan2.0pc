import { TranslationKey } from "~/i18n"
import { EUsernameType } from "~/services/api"

import { ReactComponent as EmailSignupIcon } from "./assets/icon-email-signup.svg"
import { ReactComponent as PhoneSignupIcon } from "./assets/icon-phone-signup.svg"
export const AREA_CODE = "AREA_CODE"
export const SIGNUP_AREA_CODE = "SIGNUP_AREA_CODE"

export const DEFAULT_AREA_CODE = "+86"
export const USER_NAME = "USER_NAME"
export const INITIAL_TIME_LEFT = 60
export const RETRY_LOGIN_TIMES = "RETRY_LOGIN_TIMES"

// 注册类型
/**
 * 注册类型枚举
 * @enum {number}
 */
export const RegisterType = {
  /**
   * 普通注册
   */
  GENERAL_REGISTRATION: 1,
  /**
   * H5 邀请注册
   */
  H5_INVITATION_REGISTRATION: 2,
}

/**
 * 登录类型枚举
 * @enum {number}
 */
export const SigninType = {
  PASSWORD: 1,
  EMAIL_CODE: 2,
  PHONE_CODE: 3,
}

/**
 * 路由路径对象
 * @typedef {Object} RoutePathnames
 * @property {string} LOGIN - 登录路径
 * @property {string} LOGIN_EMAIL - 邮箱登录路径
 * @property {string} LOGIN_ACCOUNT - 账号登录路径
 * @property {string} SIGNIN_CODE - 验证码登录路径
 * @property {string} SIGNIN_CODE_EMAIL - 邮箱验证码登录路径
 * @property {string} SIGNIN_PASSWORD - 密码登录路径
 * @property {string} SIGNUP_ACCOUNT - 账号注册路径
 * @property {string} SIGNUP_PHONE - 手机号注册路径
 * @property {string} SIGNUP_EMAIL - 邮箱注册路径
 * @property {string} SIGNUP_METHOD - 注册方式路径
 * @property {string} COMPLETE_INFORMATION - 完善信息路径
 * @property {string} RETRIEVE_PASSWORD_METHOD - 找回密码方式路径
 * @property {string} RETRIEVE_PASSWORD_PHONE - 手机号找回密码路径
 * @property {string} RETRIEVE_PASSWORD_EMAIL - 邮箱找回密码路径
 */
export const routePathnames = {
  LOGIN: "/login",
  LOGIN_EMAIL: "/login/email",
  LOGIN_ACCOUNT: "/login/account",
  SIGNIN_CODE: "/login/signin",
  SIGNIN_CODE_EMAIL: "/login/signin/code-email",
  SIGNIN_PASSWORD: "/login/signin/password",
  SIGNUP_ACCOUNT: "/login/signup/account",
  SIGNUP_PHONE: "/login/signup/phone",
  SIGNUP_EMAIL: "/login/signup/email",
  SIGNUP_METHOD: "/login/signup",
  COMPLETE_INFORMATION: "/login/signup/completeInformation",
  RETRIEVE_PASSWORD_METHOD: "/login/retrieve-password",
  RETRIEVE_PASSWORD_PHONE: "/login/retrieve-password/phone",
  RETRIEVE_PASSWORD_EMAIL: "/login/retrieve-password/email",
  SETUP_NETWORK: "/login/setup-network",
  SETUP_NETWORK_CORPORATE_IP_DOMAINS: "/login/setup-network/ip-domains",
}

/**
 * 登录方式对象
 * @typedef {Object} LoginMethod
 * @property {string} method - 登录方式名称
 * @property {string} path - 登录方式路径
 * @property {EUsernameType} type - 用户名类型
 * @property {string} signUp - 注册路径
 */
export type LoginMethod = {
  method: TranslationKey
  path: string
  type: EUsernameType
  signUp: string
}
export const loginMethods: LoginMethod[] = [
  { method: "手机号", path: "/login", signUp: routePathnames.SIGNUP_PHONE, type: EUsernameType.PHONE },
  { method: "邮箱", path: "/login/email", signUp: routePathnames.SIGNUP_EMAIL, type: EUsernameType.EMAIL },
  { method: "账号", path: "/login/account", signUp: routePathnames.SIGNUP_ACCOUNT, type: EUsernameType.ACCOUNT },
]

/**
 * 注册方法类型
 * @typedef {Object} SignupMethods
 * @property {string} method - 注册方法名称
 * @property {string} descriptions - 注册方法描述
 * @property {string} path - 注册方法路径
 * @property {React.ReactNode} iconNode - 注册方法图标节点
 * @property {number} type - 用户名类型
 */

export type SignupMethods = {
  method: TranslationKey
  descriptions: TranslationKey
  path: string
  iconNode: React.ReactNode
  type: number
}

/**
 * 注册方法列表
 * @type {SignupMethods[]}
 */
export const signupMethods: SignupMethods[] = [
  {
    method: "手机号注册",
    descriptions: "通过手机号和验证码注册",
    path: routePathnames.SIGNUP_PHONE,
    iconNode: <PhoneSignupIcon />,
    type: EUsernameType.PHONE,
  },
  {
    method: "邮箱注册",
    descriptions: "通过邮箱和验证码注册",
    path: routePathnames.SIGNUP_EMAIL,
    iconNode: <EmailSignupIcon />,
    type: EUsernameType.EMAIL,
  },
  // TODO: 暂时隐藏
  // {
  //   method: "账号注册",
  //   descriptions: "通过账号和密码注册",
  //   path: routePathnames.SIGNUP_ACCOUNT,
  //   iconNode: <AccountSignupIcon />,
  //   type: EUsernameType.ACCOUNT,
  // },
]

/**
 * 找回密码方法类型
 * @typedef {Object} RetrievePasswordMethods
 * @property {string} method - 找回密码方法名称
 * @property {string} descriptions - 找回密码方法描述
 * @property {string} path - 找回密码方法路径
 * @property {React.ReactNode} iconNode - 找回密码方法图标节点
 * @property {number} type - 用户名类型
 */
export type RetrievePasswordMethods = {
  method: TranslationKey
  descriptions: TranslationKey
  path: string
  iconNode: React.ReactNode
  type: number
}

/**
 * 找回密码方法列表
 * @type {RetrievePasswordMethods[]}
 */
export const retrievePasswordMethods: RetrievePasswordMethods[] = [
  {
    method: "邮箱找回",
    descriptions: "通过邮箱找回密码",
    path: routePathnames.RETRIEVE_PASSWORD_EMAIL,
    iconNode: <EmailSignupIcon />,
    type: EUsernameType.EMAIL,
  },
  {
    method: "手机号找回",
    descriptions: "通过手机号找回密码",
    path: routePathnames.RETRIEVE_PASSWORD_PHONE,
    iconNode: <PhoneSignupIcon />,
    type: EUsernameType.PHONE,
  },
]

/**
 * 设置网络方法类型
 * @typedef {Object} SetupNetworkMethods
 * @property {string} method - 设置网络方法名称
 * @property {string} path - 设置网络方法路径
 * @property {string} placeholder - 设置网络方法占位符
 */
export type SetupNetworkMethods = {
  method: TranslationKey
  path: string
  placeholder: string
}

/**
 * 设置网络方法列表
 * @type {SetupNetworkMethods[]}
 */
export const setupNetworkMethods: SetupNetworkMethods[] = [
  {
    method: "企业号",
    path: routePathnames.SETUP_NETWORK,
    placeholder: "请输入企业号",
  },
  {
    method: "IP/域名",
    path: routePathnames.SETUP_NETWORK_CORPORATE_IP_DOMAINS,
    placeholder: "IP/域名",
  },
]

/**
 * 错误信息对象
 * @typedef {Record<string, string>} ErrorMessages
 */
export type ErrorMessages = Record<string, string>
export const errorMessages: ErrorMessages = {
  [routePathnames.LOGIN]: "请输入手机号",
  [routePathnames.LOGIN_EMAIL]: "请输入邮箱或密码",
  [routePathnames.LOGIN_ACCOUNT]: "请输入账号或密码",
}

/**
 * 路由路径名映射
 * @typedef {Record<string, string>} RoutePathnames
 */

/**
 * 登录页面路由路径名映射
 * @type {RoutePathnames}
 */
export const rawRoutePathnames: Record<string, string> = {
  [routePathnames.LOGIN]: routePathnames.SIGNIN_PASSWORD,
  [routePathnames.LOGIN_EMAIL]: routePathnames.SIGNIN_PASSWORD,
  [routePathnames.LOGIN_ACCOUNT]: routePathnames.SIGNIN_PASSWORD,
}
/**
 * 用户名类型映射
 * @typedef {Record<string, EUsernameType>} UsernameTypes
 */

/**
 * 登录页面用户名类型映射
 * @type {UsernameTypes}
 */
export const usernameTypes: Record<string, EUsernameType> = {
  [routePathnames.LOGIN]: EUsernameType.PHONE,
  [routePathnames.LOGIN_EMAIL]: EUsernameType.EMAIL,
  [routePathnames.LOGIN_ACCOUNT]: EUsernameType.ACCOUNT,
}

/**
 * 登录类型映射
 * @typedef {Record<string, number>} LoginTypes
 */

/**
 * 登录页面登录类型映射
 * @type {LoginTypes}
 */
export const loginTypes: Record<string, number> = {
  [routePathnames.SIGNIN_CODE]: SigninType.PHONE_CODE,
  [routePathnames.SIGNIN_CODE_EMAIL]: SigninType.EMAIL_CODE,
  [routePathnames.SIGNIN_PASSWORD]: SigninType.PASSWORD,
}
