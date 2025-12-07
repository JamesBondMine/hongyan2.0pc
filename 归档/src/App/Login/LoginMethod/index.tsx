import React, { createContext } from "react"

export type TLoginChangeProxys = {
  account: string
  password: string
  onClickClearAccountInput: () => void
  onAccountProxy: (e: React.ChangeEvent<HTMLInputElement>) => void
}

export const LoginContext = createContext({} as TLoginChangeProxys)

// 登录方式组件
export const LoginiMethod = () => {
  return null
}
