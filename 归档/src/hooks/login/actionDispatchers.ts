import { useCallback } from "react"

import { EUsernameType } from "~/services/api"
import { loginSlice, LoginViewKey, useAppDispatch } from "~/store"

const { setViewKey, setUsername, setAreaCode, setLoginType } = loginSlice.actions

/**
 * 返回用于设置登录视图键的函数
 *
 * @returns 用于设置登录视图键的函数
 */
export const useSetLoginViewKey = () => {
  const dispatch = useAppDispatch()

  return useCallback((viewKey: LoginViewKey) => dispatch(setViewKey(viewKey)), [dispatch])
}

/**
 * 返回用于设置用户名的函数
 *
 * @returns 用于设置用户名的函数
 */
export const useSetLoginUsername = () => {
  const dispatch = useAppDispatch()

  return useCallback((username: string) => dispatch(setUsername(username)), [dispatch])
}

/**
 * 返回用于设置手机号区号的函数
 *
 * @returns 用于设置手机号区号的函数
 */
export const useSetAreaCode = () => {
  const dispatch = useAppDispatch()

  return useCallback((areaCode: string) => dispatch(setAreaCode(areaCode)), [dispatch])
}

export const useSetLoginType = () => {
  const dispatch = useAppDispatch()

  return (loginType: EUsernameType) => dispatch(setLoginType(loginType))
}
