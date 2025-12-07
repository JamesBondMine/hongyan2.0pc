import Storage from "store"

import { ESignupMethod, OssStorage } from "~/constant"

import { LoginMethod, loginMethods } from "../../authConfig"

export const useGetLoginMethods = (): LoginMethod[] => {
  const initAppData = Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data : null

  if (!initAppData) return loginMethods

  switch (initAppData.loginMethod) {
    case ESignupMethod.SIGNUP_ACCOUNT:
      return [loginMethods[2]]
    case ESignupMethod.SIGNUP_EMAIL:
      return [loginMethods[1]]
    case ESignupMethod.SIGNUP_PHONE:
      return [loginMethods[0]]
    case ESignupMethod.SIGNUP_PHONE_AND_EMAIL:
      return [loginMethods[0], loginMethods[1]]
    case ESignupMethod.SIGNUP_PHONE_AND_ACCOUNT:
      return [loginMethods[0], loginMethods[2]]
    case ESignupMethod.SIGNUP_EMAIL_AND_ACCOUNT:
      return [loginMethods[1], loginMethods[2]]
    case ESignupMethod.SIGNUP_PHONE_AND_EMAIL_AND_ACCOUNT:
      return loginMethods
    default:
      return loginMethods
  }
}
