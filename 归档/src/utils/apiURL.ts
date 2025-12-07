import Storage from "store"

import { OssStorage, SystemConfigEnum } from "~/constant"

import { makeFileUrl } from "./files"

/**
 * 获取 websocket 连接地址
 *
 * @returns websocket 连接地址
 */

//TODO: 暂时注释，后面可能改回来
export const getWSURL = () => {
  // if (isElectronEnvironment) {
  return `${Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).tcp : ""}`
  // }

  // return `${location.protocol === "https:" ? "wss" : "ws"}://${location.hostname}:${location.port}/ws`
}

/**
 * 获取 http 请求前缀地址
 *
 * @param path 请求前缀路径
 * @returns http 请求前缀地址
 */

//TODO: 暂时注释，后面可能改回来
export const getAPIBaseURL = (path = "/") => {
  const bestNode = Storage.get(SystemConfigEnum.OPTIMAL_NODE)

  if (bestNode) return bestNode + path

  // if (isElectronEnvironment) {
  return Storage.get(OssStorage.HTTP_NETWORK) ? `${Storage.get(OssStorage.HTTP_NETWORK).http}${path}` : ""
  // }

  // return `${path}`
}

export const isHttp = (url: string) =>
  url.startsWith("http://") || url.startsWith("https://") ? url : makeFileUrl(url)

export const handleHttpUrl = (url: string) => {
  const removeProtocolHeaderUrl = url.replace(/^https?:\/\//, "")

  return `https://${removeProtocolHeaderUrl}`
}
