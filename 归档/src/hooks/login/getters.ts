import { LoginViewKey, useAppSelector } from "~/store"

/**
 * 返回当前视图键
 *
 * @returns 视图键
 */
export const useLoginViewKey = () => useAppSelector((state) => state.login.viewKey as LoginViewKey)

/**
 * 返回登录用户名
 *
 * @returns 登录用户名
 */
export const useLoginUsername = () => useAppSelector((state) => state.login.username)

/**
 * 返回手机号区号
 *
 * @returns 手机号区号
 */
export const useAreaCode = () => useAppSelector((state) => state.login.areaCode)

//登录类型
export const useLoginType = () => useAppSelector((state) => state.login.loginType)
