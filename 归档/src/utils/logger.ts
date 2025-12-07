import Storage from "store"

import { LS_KEY_USER_INFO } from "~/constant"

// 日志导出
export async function exportLogs(options?: { startDate: string; endDate: string }) {
  if (!window.__ELECTRON_CONTEXT_SYSTEM_LOGS__) {
    return {
      success: false,
      message: "",
    }
  }

  try {
    return await window.__ELECTRON_CONTEXT_SYSTEM_LOGS__.exportLogs(options)
  } catch (err) {
    return {
      success: false,
      message: "",
    }
  }
}

function getStorageUserInfo() {
  const userInfo = Storage.get(LS_KEY_USER_INFO)

  if (!userInfo) return "[undefined]"

  return `${userInfo.nickname}(${userInfo.userName}-${userInfo.userUID})`
}

// 写入日志
export function logInfo(...params: any[]) {
  if (!window.__ELECTRON_CONTEXT_SYSTEM_LOGS__) return

  const userInfo = getStorageUserInfo()

  window.__ELECTRON_CONTEXT_SYSTEM_LOGS__.logInfo(["[userInfo]", userInfo, ...params])
}

// 写入日志
export function logError(...params: any[]) {
  if (!window.__ELECTRON_CONTEXT_SYSTEM_LOGS__) return

  const userInfo = getStorageUserInfo()

  window.__ELECTRON_CONTEXT_SYSTEM_LOGS__.logError(["[userInfo]", userInfo, ...params])
}
