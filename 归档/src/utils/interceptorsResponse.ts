import { AxiosResponse } from "axios"
import { t } from "i18next"

import { showToast } from "~/components/UncappedToast"
import { TranslationKey } from "~/i18n"

import { delayLogReport, LOG_TYPE } from "./logUpload" // 整合上报数据

// 整合上报数据
const handleResponseData = (response: AxiosResponse): string => {
  return JSON.stringify({
    title: response.data.code ? `【${response.data.code}】${response.data.message}` : "网络异常",
    headers: response.config.headers,
    baseURL: response.config.baseURL,
    url: response.config.url,
    body: response.config.data,
    data: response.data,
  })
}

// axios 响应拦截器
export const interceptorsResponse = (response: AxiosResponse): AxiosResponse => {
  if (response.data && response.data.code) {
    const errorCodeKey = (response.data.code + "") as TranslationKey

    if (errorCodeKey === "90018") {
      const rawMessage = response.data.message
      const errorMessage = t("登录IP不在白名单内", { ip: rawMessage })
      response.data.message = errorMessage
      response.data.rawMessage = rawMessage
      // 显示错误弹框
      showToast(errorMessage)
    } else {
      const message = t(errorCodeKey)

      if (message && message !== errorCodeKey) {
        const rawMessage = response.data.message
        response.data.message = message
        response.data.rawMessage = rawMessage
      }
    }
  }

  // 请求返回非 200，或 200且失败 进行日志写入
  if (response.status !== 200 || (response.status === 200 && response.data.code !== 10000)) {
    const result = handleResponseData(response)
    delayLogReport("网络异常", { content: result }, LOG_TYPE.SHORT_CONNECT)
  }

  return response
}

// 上报短连接日志
// export const serverInterceptors = (title?: string, content?: string, isPush?: boolean, deviceId?: string) => {
//   const result = JSON.stringify({
//     path: location.href,
//     deviceId: session.deviceUuid,
//     deviceType: Storage.get("CPU") || "",
//     timer: new Date().getTime(),
//     userId: session.userId || "未知用户",
//     appVersion: getFullAppVersion(),
//     title,
//     content,
//   })
//
//   handleWriteLog(result, 3)
//
//   if (isPush) {
//     handleReportLog(deviceId)
//   }
// }

// ws 消息拦截
// export const serverMessageInterceptors = (
//   serverMessage?: IMServerMessage,
//   content?: string,
//   isPush?: boolean,
//   deviceId?: string,
// ) => {
//   const result = JSON.stringify({
//     path: Storage.get("wsUrl"),
//     deviceId: session.deviceUuid,
//     deviceType: Storage.get("CPU") || "",
//     timer: new Date().getTime(),
//     userId: session.userId || "未知用户",
//     code: serverMessage ? serverMessage.sMsgType : "",
//     message: serverMessage ? serverMessage.messageBody : "",
//     appVersion: getFullAppVersion(),
//     content,
//   })
//
//   handleWriteLog(result, 2)
//
//   if (isPush) {
//     handleReportLog(deviceId)
//   }
// }

// 页面崩溃上报
// export const appErrorInterceptors = (data: FallbackProps) => {
//   const result = JSON.stringify({
//     path: "",
//     deviceId: session.deviceUuid,
//     deviceType: Storage.get("CPU") || "",
//     timer: new Date().getTime(),
//     userId: session.userId || "未知用户",
//     code: "",
//     message: data.error,
//     appVersion: getFullAppVersion(),
//   })
//
//   handleWriteLog(result, 1)
// }
