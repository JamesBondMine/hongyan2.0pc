import { AxiosResponse, InternalAxiosRequestConfig } from "axios"
import CryptoJS from "crypto-js"
import { isString, orderBy } from "lodash"
import md5 from "md5"
import Storage from "store"

import { OssStorage, SystemConfigEnum } from "~/constant"
import { OptimalNodeItemType } from "~/services/java/pickBest"
import { session } from "~/session"

import { customDispatchEvent, customEvents } from "./customDispatchEvent"

// 配置路径
const systemConfigPath = "system/v2/getSystemConfig"
// 验签数值
const signatureTenantCode = "getSystemConfig"
// 加密数值
const decryptTenantCode = "s1St@m(0N1g"
const decryptSalt = "YoM@-@L3"

// 判断字符串是否纯数字
function isPureDigital(str: string) {
  return /^\d+$/.test(str)
}

// 解析 JSON
function jsonParse(jsonStr: string) {
  try {
    // 判断是否纯数字，纯数字解析会导致超过 18 位被截断
    if (isPureDigital(jsonStr)) return jsonStr

    return JSON.parse(jsonStr)
  } catch (err) {
    return jsonStr
  }
}

// 生成加密密钥
function generateSecretKey(secret: string) {
  const secretShaStr = CryptoJS.SHA1(secret).toString()
  const secretKey = CryptoJS.SHA1(secretShaStr).words.splice(0, 4)

  return CryptoJS.lib.WordArray.create(secretKey)
}

// 将新数据加入数组时去重
function addUniqueItem(arr: any[], newItem: any) {
  arr.push(newItem)

  return [...new Set(arr)]
}

// 是否 http/https
export function isHttpLink(url: string) {
  const httpRegex = /^https?:\/\/[^ "]+$/

  return httpRegex.test(url)
}

/**
 * 返回 url string 中不包含 ? 后的内容
 * 示例：system/getSystemConfig?abc=111 => system/getSystemConfig
 */
export function filterUrlSearch(url: string) {
  if (url.indexOf("?") === -1) return url.slice(1)

  return url.split("?")[0].slice(1)
}

/**
 * 返回 url 中 pathname 不包含 第一个 / 的 url
 * 示例：https://abc.com/biz/system/getSystemConfig?abc=111 => system/getSystemConfig
 */
export function filterUrlPathName(url: string) {
  const urlPathname = new URL(url).pathname
  const urlPathArr = urlPathname.split("/")

  return urlPathArr.slice(2).join("/") || ""
}

// 生成随机字符串
export function generateRandomString(length: number) {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
  let result = ""
  const charactersLength = chars.length

  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * charactersLength))
  }

  return result
}

// 生成接口签名
export function generateSignature(url: string, str: string) {
  const timestamp = Date.now()
  const param = timestamp + url + md5(str + timestamp)
  const nonce = generateRandomString(8)
  const slat = "Y0m1^@1k"
  const shaStr = CryptoJS.SHA1(`${slat}~${param}-${nonce}`)
  const signature = nonce.substring(0, 4) + shaStr + nonce.substring(4, 8)

  return {
    timestamp,
    signature,
  }
}

// 数据解密
export function decryptData(targetStr: string, secret: string) {
  const secretKey = generateSecretKey(secret)

  try {
    // 解密
    const decryptedBytes = CryptoJS.AES.decrypt(targetStr, secretKey, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7,
    })

    return decryptedBytes.toString(CryptoJS.enc.Utf8)
  } catch (err) {
    return ""
  }
}

// 验签请求拦截
export const signatureInterceptorsRequest = (config: InternalAxiosRequestConfig) => {
  if (config.url) {
    let requestUrl

    if (isHttpLink(config.url)) {
      requestUrl = filterUrlPathName(config.url)
    } else {
      requestUrl = filterUrlPathName(config.baseURL + config.url)
    }

    let tenantCode = session.tenantCode

    if (requestUrl === systemConfigPath) {
      tenantCode = signatureTenantCode
    }

    if (tenantCode) {
      const { signature, timestamp } = generateSignature(requestUrl, tenantCode)
      config.headers.set("signature", signature)
      config.headers.set("timestamp", timestamp)
    }
  }

  return config
}

// 解密响应拦截
export const decryptInterceptorsResponse = (response: AxiosResponse) => {
  const pathName = response.config.url

  if (pathName) {
    let tenantCode = session.tenantCode

    if (pathName.includes(systemConfigPath)) {
      tenantCode = decryptTenantCode
    }

    // const initAppData = Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data : null

    const data = response.data.data

    // 对所有返回值 为字符串 的数据进行解密
    if (tenantCode && data && isString(data)) {
      // 密钥
      const secretKey = `${decryptSalt}^${tenantCode}`
      // 解密数据
      const decryptRes = decryptData(data, secretKey)

      if (!decryptRes) return response

      // 格式化数据
      response.data.data = jsonParse(decryptRes)

      // console.log(tenantCode, "解密地址:", pathName, "解密结果:", response.data.data, typeof response.data.data)

      return response
    }
  }

  return response
}

// 获取域名部分
export function getDomain(url: string) {
  if (!isHttpLink(url)) return ""

  const parsedUrl = new URL(url)

  return parsedUrl.hostname
}

// 替换域名部分
export function replaceDomain(originalUrl: string, newDomain: string) {
  if (!originalUrl) return newDomain

  return originalUrl.replace(/^(https?:\/\/[^/]+)/, newDomain)
}

// 格式化请求 url，没有 https 添加上
export function formateHeaderUrl(domain: string) {
  const removeProtocolHeaderUrl = domain.replace(/^https?:\/\//, "")

  return `https://${removeProtocolHeaderUrl}`
}

// 根据请求失败返回 code，判断是否接口不通
export function isAccessInterface(errorCode: string) {
  return ["ERR_BAD_REQUEST", "ERR_BAD_RESPONSE", "ECONNABORTED", "ERR_NETWORK"].includes(errorCode)
}

// 清空已访问节点列表
export function clearVisitedNodes() {
  Storage.remove(SystemConfigEnum.OPTIMAL_NODE_VISITED)
}

// 获取最佳节点信息，排除当前节点
export function getBestOptimalNode(currentDomain: string) {
  // 本地缓存节点列表
  const allNodes: OptimalNodeItemType[] = Storage.get(SystemConfigEnum.OPTIMAL_NODE_LIST)

  // 本地未获取到节点列表，说明择优未触发
  if (!allNodes || allNodes.length === 0) return { isInitOptimal: false, bestDomain: "" }

  // 已访问节点列表
  const visitedNodes = Storage.get(SystemConfigEnum.OPTIMAL_NODE_VISITED) || []
  const currentUrl = formateHeaderUrl(currentDomain)
  const newVisitedNodes = addUniqueItem(visitedNodes, currentUrl)
  // 缓存已访问节点列表
  Storage.set(SystemConfigEnum.OPTIMAL_NODE_VISITED, newVisitedNodes)

  // 过滤当前节点，以访问节点以及没有成功的节点
  const filterNodes = allNodes.filter((node) => !newVisitedNodes.includes(node.ipStr) && node.isSuccess)

  if (!filterNodes.length) return { isInitOptimal: true, bestDomain: "" }

  // 剩余节点按照成功次数，请求时间排序
  const sortNodes = orderBy(filterNodes, ["successNum", "consumeTime"], ["desc", "asc"])
  // 最优节点信息
  const bestDomain = sortNodes[0].ipStr

  // 存储最优节点信息
  Storage.set(SystemConfigEnum.OPTIMAL_NODE, bestDomain)
  // 更新请求地址信息
  customDispatchEvent(customEvents.UPDATE_HTTP)

  // 返回最优节点信息
  return { isInitOptimal: true, bestDomain }
}

// 是否展示失败消息提示
export function isShowErrorMessage(error: any) {
  if (!error.message) return false

  /**
   * allNodeDisabled - 所有择优节点异常
   * 51002 - 阿里云无感验证异常，需进行二次验证
   * 51006 - 阿里云验证超时
   * 90018 - 登录 IP 不在 白名单
   */
  return !["allNodeDisabled", 51002, 51006, 90018].includes(error.code)
}
