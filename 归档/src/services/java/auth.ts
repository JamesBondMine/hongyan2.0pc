import type { CheckUserPasswordFunction, UpdatePasswordFunction, getUserpwdFunction } from "~/services/api"
import { session } from "~/session"

import { authClient } from "./clients"
import { encryptPassword } from "./login"

/**
 * 校验密码是否一致
 * @param encryptKey 加密密钥
 * @param password 密码
 * @param userUid 用户 ID
 */
export const checkPassword: CheckUserPasswordFunction = async (password) => {
  const encryptKey = await authClient.login.generateEncryptKeyV2()

  const encryptedPassword = await encryptPassword(encryptKey, password)

  return authClient.auth.checkUserPassword(encryptKey, encryptedPassword, session.userId)
}

/**
 * 更新密码
 * @param encryptKey 加密密钥
 * @param password 密码
 * @param userUid 用户 ID
 */
export const updatePassword: UpdatePasswordFunction = async (password) => {
  const encryptKey = await authClient.login.generateEncryptKeyV2()
  const encryptedPassword = await encryptPassword(encryptKey, password)

  return authClient.auth.resetPassword(encryptKey, encryptedPassword, session.userId)
}
/**
 * 检查用户是否存在以及是否设置密码
 * @param encryptKey 加密密钥
 * @param nickName 	用户昵称
 * @returns 检查用户是否存在以及是否设置密码
 */
export const getUserpwd: getUserpwdFunction = async (
  nickName: string,
  loginType: number,
  loginInfo: string,
  areaCode: string,
  type?: number | undefined,
) => {
  const encryptKey = await authClient.login.generateEncryptKeyV2()
  const userPwd = await authClient.auth.getUserpwd(encryptKey, nickName, loginType, loginInfo, areaCode, type)

  return userPwd
}
