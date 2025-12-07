import Storage from "store"

import { LOCAL_LOGIN_USER_DB_VERSION } from "~/constant"
import { EUsernameType } from "~/services/api"

export function setLoginConfigDB(pragmas: {
  loginAccount: string
  loginType: EUsernameType
  password?: string
  deleteTableUnique?: string
}) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    window.__ELECTRON_CONTEXT_DB_BRIDGE__.setLoginAndUserConfig({
      loginNetwork: Storage.get("CORPORATE_NUMBER"),
      // 变更新的判断值
      deleteTableUnique: LOCAL_LOGIN_USER_DB_VERSION,
      ...pragmas,
    })
  }
}

export async function getLoginConfigDBByLoginNetwork(loginNetwork: string) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getLoginAndUserConfig(loginNetwork)
    } catch (e) {
      return undefined
    }
  }
}

export async function getLoginConfigDBByLoginNetworkAll(data: { loginNetwork?: string; loginType?: number }) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getLoginAndUserConfigAll(data)
    } catch (e) {
      return undefined
    }
  }
}

export async function deleteLoginAndUserConfig(data: { loginNetwork: string; loginAccount: string }) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteLoginAndUserConfig(data)
    } catch (e) {
      return undefined
    }
  }
}

export async function getLoginConfigDBLatest() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getLoginAndUserConfigLatest()
    } catch (e) {
      return undefined
    }
  }
}

type CurrentUserConfig = {
  userId: string
  winShowHideHotkey?: string
  systemNotification?: boolean
}

// 当前登陆用户，保存系统配置
export async function setCurrentUserConfigDB(data: CurrentUserConfig) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.setCurrentUserConfig(data)
    } catch (e) {
      return undefined
    }
  }
}

// 获取配置
export async function getCurrentUserConfigDB(userId: string) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getCurrentUserConfig(userId)
    } catch (e) {
      return undefined
    }
  }
}

// 初始化 LoginAndUserConfigDB
export async function openLoginAndUserConfigDB() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.openLoginAndUserConfigDB()
    } catch (e) {
      return undefined
    }
  }
}

// 清空本地数据
export async function clearLocalDBCache() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.clearLocalDBCache()
    } catch (e) {
      return { message: "清空本地缓存失败", success: false }
    }
  }
}

// 关闭数据库连接
export async function closeLocalDBConnection() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.closeLocalDBConnection()
    } catch (e) {
      return { message: "数据库连接关闭失败", success: false }
    }
  }
}

// 清空登录用户数据
export async function clearLoginAndUserDBCache() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.clearLoginAndUserDBCache()
    } catch (e) {
      return { message: "清空本地缓存失败", success: false }
    }
  }
}

// 清空loginAndUserConfig表
export async function dropLoginAndUserConfigDB() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.dropLoginAndUserConfig()
    } catch (e) {
      return { message: "清空本地缓存失败", success: false }
    }
  }
}

export const setVisibleMaximizeBtn = (show = false) => {
  const maximizeElement = document.getElementById("maximize-button")

  if (maximizeElement) {
    maximizeElement.style.display = show ? "inline-block" : "none"
  }
}

// 登录完成调整窗口
export async function resizeElectronMaxWindow() {
  setVisibleMaximizeBtn(true)

  if (window.__ELECTRON_CONTEXT_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_BRIDGE__.resizeMaxWindow()
    } catch (e) {
      return { message: "resize window fail", success: false }
    }
  }
}

export async function resizeElectronMinWindow() {
  setVisibleMaximizeBtn(false)

  if (window.__ELECTRON_CONTEXT_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_BRIDGE__.resizeMinWindow()
    } catch (e) {
      return { message: "resize window fail", success: false }
    }
  }
}

export const passwordPattern1 = /^.{6,16}$/

export const passwordPattern2 = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*\-+=/\\?:;,.~`_"']*$/

export const passwordTypePattern = /^[A-Za-z\d!@#$%^&*\-+=/\\?:;,.~`_"']*$/
