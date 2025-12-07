// 用户名类型
export enum EUsernameType {
  ACCOUNT = 1, // 用户名为账号
  EMAIL = 2, // 用户名为邮箱
  PHONE = 3, // 用户名为手机号
}

// 用户名类型对应的注册类型标识
export const usernameTypeToRegisterType = {
  [EUsernameType.ACCOUNT]: "account",
  [EUsernameType.EMAIL]: "email",
  [EUsernameType.PHONE]: "phone",
} as const

// 验证码类型
export enum EVerificationCodeType {
  REGISTRATION = 1, // 注册
  LOGIN = 2, // 登录
  RETRIEVE_PASSWORD = 3, // 找回密码
}

// 验证码类型
export type NoSenseVerifyCodeType = {
  // 图文验证码
  code?: string
  // 腾讯验证 - 本次验证的随机串
  randstr?: string
  // 腾讯验证 - 验证成功的票据
  ticket?: string
  // 阿里验证
  captchaVerifyParam?: string
}

export type TSendVerificationCode = {
  loginInfo: string // 登录账号信息
  loginType: EUsernameType // 登录类型,1是用户名，2是邮箱，3是手机号
  areaCode?: string
  verificationCodeType: EVerificationCodeType
} & NoSenseVerifyCodeType

// 校验验证码
export type TVerificationCode = {
  loginInfo: string
  loginType: EUsernameType
  code: string
  type: EVerificationCodeType
}

export type TLogin = {
  encryptKey?: string
  password?: string
  loginFailVerifyCode?: string
} & TSendVerificationCode
