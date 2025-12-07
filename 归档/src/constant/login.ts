export const AREA_CODE = "AREA_CODE"
export const DEFAULT_AREA_CODE = "+86"

export const RETRY_LOGIN_TIMES = "RETRY_LOGIN_TIMES"

export enum ESignupMethod {
  SIGNUP_ACCOUNT = "1", //账号
  SIGNUP_EMAIL = "2", //邮箱
  SIGNUP_PHONE = "3", //手机号
  SIGNUP_PHONE_AND_EMAIL = "4", //手机号+邮箱
  SIGNUP_PHONE_AND_ACCOUNT = "5", //手机号+账号
  SIGNUP_EMAIL_AND_ACCOUNT = "6", //邮箱+账号
  SIGNUP_PHONE_AND_EMAIL_AND_ACCOUNT = "7", //手机号+邮箱+账号
}

export enum CaptchaVersionEnum {
  // 无, 关闭验证码
  NONE = "1",
  // 图文验证码
  PHOTO = "2",
  // 腾讯云验证码
  TENCENT = "3",
  // 阿里云验证码
  ALIYUN = "4",
}

// 腾讯云无感验证配置
export const TENCENT_APP_ID = "189974576"

// 阿里云无感验证配置
export const ALIYUN_SCENE_ID = "7dmqqchq8"
export const ALIYUN_PREFIX = "xxslmpl"
