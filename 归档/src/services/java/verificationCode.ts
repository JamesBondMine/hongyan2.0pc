import type {
  GetCreateTextVerCodeFunction,
  GetVerificationCodeFunction,
  VerifyingVerificationCodeFunction,
} from "~/services/api"

import { authClient } from "./clients"

/**
 * 获取验证码
 */
export const getVerificationCode: GetVerificationCodeFunction = async () => {
  return authClient.verificationCode.createCodeV2()
}

/**
 * 校验验证码
 * @param verificationCode 验证码
 */
export const verifyingVerificationCode: VerifyingVerificationCodeFunction = async (verificationCode: string) => {
  return authClient.verificationCode.checkVerificationV2(verificationCode)
}

/**
 * 登录错误多次-生成验证码
 */
export const getCreateTextVerCode: GetCreateTextVerCodeFunction = async (loginName, type) => {
  return authClient.verificationCode.createTextVerCode(loginName, type)
}
