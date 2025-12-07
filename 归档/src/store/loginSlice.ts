import { createSlice, PayloadAction } from "@reduxjs/toolkit"
import Storage from "store"

import { AREA_CODE, DEFAULT_AREA_CODE } from "~/App/Login/authConfig"
import { EUsernameType } from "~/services/api"

/**
 * 登录/注册 视图键
 */
export enum LoginViewKey {
  LANDING = "LANDING",
  SIGN_IN = "SIGN_IN",
  SIGN_UP = "SIGN_UP",
  PHONE = "PHONE",
  EMAIL = "EMAIL",
  ACCOUNT = "ACCOUNT",
  SETTING_SERVER_ID = "SETTING_SERVER_ID",
  PASSWORD = "PASSWORD",
  PHONE_CODE_LOGIN = "PHONE_CODE_LOGIN",
  EMAIL_CODE_LOGIN = "EMAIL_CODE_LOGIN",
}

export type TLoginViewKey = "PHONE" | "EMAIL" | "ACCOUNT"

/**
 * 登录/注册 slice
 */
export const loginSlice = createSlice({
  name: "login",
  initialState: {
    username: "",
    loginType: EUsernameType.PHONE,
    viewKey: LoginViewKey.LANDING,
    areaCode: Storage.get(AREA_CODE) ?? DEFAULT_AREA_CODE,
  },
  reducers: {
    setViewKey(state, action: PayloadAction<LoginViewKey>) {
      state.viewKey = action.payload
    },
    setUsername(state, action: PayloadAction<string>) {
      state.username = action.payload
    },
    setAreaCode(state, action: PayloadAction<string>) {
      state.areaCode = action.payload
    },
    setLoginType(state, action: PayloadAction<EUsernameType>) {
      state.loginType = action.payload
    },
  },
})
