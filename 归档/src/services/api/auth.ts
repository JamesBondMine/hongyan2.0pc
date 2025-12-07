/**
 * 校验密码是否一致
 *
 * @param password 密码
 * @return 密码是否一致
 */
export type CheckUserPasswordFunction = (password: string) => Promise<boolean>

/**
 * 更新密码
 *
 * @param password 密码
 * @return 更新密码
 */
export type UpdatePasswordFunction = (password: string) => Promise<boolean>
/**
 * 检查用户是否存在以及是否设置密码
 *
 * @param password 密码
 * @return 更新密码
 */
export type getUserpwdFunction = (
  nickName: string,
  loginType: number,
  loginInfo: string,
  areaCode: string,
  type?: number,
) => Promise<boolean>
