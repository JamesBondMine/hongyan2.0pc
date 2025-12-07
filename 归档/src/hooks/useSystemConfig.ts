import { useNavigate } from "react-router"
import Storage from "store"

import { OssStorage } from "~/constant"
import { bizClient } from "~/services/java/clients"
import { customDispatchEvent, customEvents } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

export const useSystemConfig = () => {
  const navigate = useNavigate()
  const flashToast = useFlashToast()
  const shouldPath = Storage.get(OssStorage.SHOULD_PATH)

  return async (url: string, corporateNumber?: string, pathname?: string) => {
    try {
      const httpsUrl = `https://${url}`
      const res = await bizClient.system.getHttpSystemConfigV2(httpsUrl)
      Storage.set(OssStorage.HTTP_NETWORK, { data: res, http: httpsUrl, tcp: `wss://${url}/ws` })
      Storage.set(OssStorage.CORPORATE_NUMBER, corporateNumber ?? url)
      customDispatchEvent(customEvents.UPDATE_HTTP)

      flashToast("加入服务器成功")
      navigate(pathname || shouldPath?.path)
    } catch (err) {
      const httpUrl = `http://${url}`

      try {
        const res = await bizClient.system.getHttpSystemConfigV2(httpUrl)
        Storage.set(OssStorage.HTTP_NETWORK, { data: res, http: httpUrl, tcp: `ws://${url}/ws` })
        Storage.set(OssStorage.CORPORATE_NUMBER, corporateNumber ?? url)

        customDispatchEvent(customEvents.UPDATE_HTTP)

        flashToast("加入服务器成功")
        navigate(pathname || shouldPath?.path)
      } catch (error: any) {
        if (error.message === "UNKNOWN") return flashToast("服务器连接失败")

        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
    }
  }
}

function doDns(dns: string) {
  // 创建一个 URL 对象，如果没有协议头则默认加上 'https://'
  const urlString = dns.startsWith("http://") || dns.startsWith("https://") ? dns : "https://" + dns
  const url = new URL(urlString)

  // 如果没有指定端口，设置默认端口
  if (!url.port) {
    url.port = url.protocol === "https:" ? "443" : "80"
  }

  return url.href.slice(0, -1) // 去掉末尾'/'
}

export const useSystemConfig2 = () => {
  const navigate = useNavigate()
  const flashToast = useFlashToast()
  const shouldPath = Storage.get(OssStorage.SHOULD_PATH)

  return async (url: string, corporateNumber?: string, pathname?: string) => {
    const httpUrl = doDns(url)
    const wsUrl = `wss://${url}/ws`

    try {
      Storage.set(OssStorage.CORPORATE_NUMBER, corporateNumber ?? url)

      const res = await bizClient.system.getHttpSystemConfigV2(httpUrl)
      Storage.set(OssStorage.HTTP_NETWORK, { data: res, http: httpUrl, tcp: wsUrl })
      Storage.set("wsUrl", wsUrl)
      customDispatchEvent(customEvents.UPDATE_HTTP)

      flashToast("加入服务器成功")
      navigate(pathname || shouldPath?.path)
    } catch (error: any) {
      if (error.message === "UNKNOWN") return flashToast("获取系统配置失败")

      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }
}
