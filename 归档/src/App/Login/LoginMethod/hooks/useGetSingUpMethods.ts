import Storage from "store"

import { ESignupMethod, OssStorage } from "~/constant"
import { EUsernameType, usernameTypeToRegisterType } from "~/services/api"

/**
 * 获取注册方式列表
 * @returns {SignupMethods[]} 注册方式列表
 */
export const getSingUpMethods = (): ("account" | "email" | "phone")[] => {
  const initAppData = Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data : null

  if (!initAppData) return ["phone", "email", "account"]

  switch (initAppData.registerMethod) {
    case ESignupMethod.SIGNUP_ACCOUNT:
      return ["account"]
    case ESignupMethod.SIGNUP_EMAIL:
      return ["email"]
    case ESignupMethod.SIGNUP_PHONE:
      return ["phone"]
    case ESignupMethod.SIGNUP_PHONE_AND_EMAIL:
      return ["phone", "email"]
    case ESignupMethod.SIGNUP_PHONE_AND_ACCOUNT:
      return ["phone", "account"]
    case ESignupMethod.SIGNUP_EMAIL_AND_ACCOUNT:
      return ["email", "account"]
    case ESignupMethod.SIGNUP_PHONE_AND_EMAIL_AND_ACCOUNT:
      return ["phone", "email", "account"]
    default:
      return ["phone", "email", "account"]
  }
}

// loginType是否有对应的注册方式
export const isLoginHasRegister = (loginType: number) => {
  const registerTypes = getSingUpMethods()

  const registerType = usernameTypeToRegisterType[String(loginType) as `${EUsernameType}`]

  if (!registerType) return false

  return registerTypes.includes(registerType)
}
