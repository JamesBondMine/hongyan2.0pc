import { AxiosRequestConfig } from "axios"

import { delayLogReport, LOG_TYPE } from "./logUpload"

const networkOutage = (config: AxiosRequestConfig): string => {
  return JSON.stringify({
    title: "网络异常",
    headers: config.headers,
    baseURL: config.baseURL,
    url: config.url,
    body: config.data,
  })
}

// axios 请求拦截器
export const interceptorsRequest = (req: AxiosRequestConfig): AxiosRequestConfig => {
  // if (document.getElementById("onlineType")) {
  //   const dataElement = document.getElementById("onlineType")

  //   if ((dataElement as HTMLElement).innerText !== "online") {
  //     const result = networkOutage(req)
  //     delayLogReport("网络异常", { content: result }, LOG_TYPE.SHORT_CONNECT)
  //   }
  // }

  return req
}
