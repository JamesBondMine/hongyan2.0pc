import md5 from "md5"
import Storage from "store"
import { v4 as uuidv4 } from "uuid"

import { SystemConfigEnum } from "~/constant"

export type SystemConfigType = {
  loginNetwork: string
  configOption: string
  configVal: string
}

// 插入或更新
export async function upsertOneSystemConfig(insertData: SystemConfigType) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneSystemConfig(insertData)
    } catch (error) {
      return { message: `插入或更新失败: ${error}`, success: false }
    }
  }
}

// 获取单个
export async function getOneSystemConfig(loginNetwork: string, configOption: string): Promise<string | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getOneSystemConfig({ loginNetwork, configOption })
    } catch (error) {
      return undefined
    }
  }
}

// 删除当前表
export async function dropSystemConfig() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.dropSystemConfig()
    } catch (error) {
      return undefined
    }
  }
}

// 获取并设置设备 id
const setMacAndGetContent = (mac: string) => {
  if (window.__ELECTRON_CONTEXT_BRIDGE__) {
    window.__ELECTRON_CONTEXT_BRIDGE__.getMac({ mac })
    window.__ELECTRON_CONTEXT_BRIDGE__.sendmac((_event: unknown, val: { content: string }) => {
      Storage.set("macid", val.content)
    })
  }
}

// 获取设备 id
const getUserMacIp = async () => {
  return new Promise((resolve) => {
    setMacAndGetContent("Send an instruction to ipcMain")
    setTimeout(() => {
      resolve(true)
    }, 100)
  })
}

// 设备 ID 存入缓存
export const updateStorageDeviceUuid = async () => {
  // 先从数据库中获取设备id
  const deviceId = await getOneSystemConfig(SystemConfigEnum.DEVICE_CONFIG, SystemConfigEnum.DEVICE_UUID)

  if (deviceId) {
    Storage.set(SystemConfigEnum.DEVICE_UUID, deviceId)

    return
  }

  await getUserMacIp()

  // 不存在设备 id,重新生成唯一 id
  const macId = Storage.get("macid") || uuidv4()
  const md5DeviceUuid = md5(macId as string)
  // 存储到数据库
  upsertOneSystemConfig({
    loginNetwork: SystemConfigEnum.DEVICE_CONFIG,
    configOption: SystemConfigEnum.DEVICE_UUID,
    configVal: md5DeviceUuid,
  })
  // 存入缓存
  Storage.set(SystemConfigEnum.DEVICE_UUID, md5DeviceUuid)
}

// 获取代理配置信息
export const getProxyConfig = async () => {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getProxyConfig()
    } catch (error) {
      return undefined
    }
  }
}

// 保存代理配置信息
export const saveProxyConfig = async (proxyConfig: any) => {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.saveProxyConfig(proxyConfig)
    } catch (error) {
      return undefined
    }
  }
}
// 开启代理
export const enableSystemProxy = async () => {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.enableSystemProxy()
    } catch (error) {
      return undefined
    }
  }
}
// 关闭代理
export const disableSystemProxy = async () => {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.disableSystemProxy()
    } catch (error) {
      return undefined
    }
  }
}

// 测试代理
export const testProxy = async (proxyConfig: any) => {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.testProxy(proxyConfig)
    } catch (error) {
      return undefined
    }
  }
}

export const rawDownloadFile = async ({
  url,
  filename,
  dataBase64,
}: {
  url: string
  filename: string
  dataBase64?: string
}) => {
  console.log("======== rawDownloadFile 被调用 ========")
  console.log("url:", url)
  console.log("filename:", filename)
  console.log("dataBase64:", dataBase64 ? `Base64 字符串 (${dataBase64.length} 字符)` : "无")

  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    console.log("Electron Bridge 存在，调用 downloadURL API")
    try {
      const result = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.downloadURL({ url, filename, dataBase64 })
      console.log("downloadURL API 调用成功，结果:", result)
      console.log("======== rawDownloadFile 结束（成功） ========")

      return result
    } catch (error) {
      console.error("downloadURL API 调用失败:", error)
      console.log("======== rawDownloadFile 结束（失败） ========")

      return undefined
    }
  } else {
    console.warn("Electron Bridge 不存在，无法下载")
    console.log("======== rawDownloadFile 结束（Bridge不存在） ========")
  }
}

export const rawCopyCacheFile = async (data: { url: string; suggestedName?: string; data?: ArrayBuffer }) => {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      const result = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.copyCacheFile(data)

      return result
    } catch (error) {
      return undefined
    }
  }
}
