import CryptoJS from "crypto-js"

import { bizClient } from "~/services/java/clients"
import { ipv6ToString } from "~/utils/httpDns"

import { NetworkBaseConfig } from "../networkBaseConfig"

/**
 * DNS解析结果接口
 */
export interface DNSItemResult {
  ip: string
  getPathURL: string
  NDSCode: number
  success: boolean
  error?: string
}

/*
 * 导航地址
 * */
export interface NavURLItem {
  url: string
  navCode: number
  NDSCode: number
  // 是否是兜底地址
  isFallback?: boolean
}

/*
 * 查询导航结果
 * */
export interface HTTOPDNSResult {
  navList: NavURLItem[]
  DNSResultCode: number
}

/**
 * HTTP DNS解析模块
 * 负责域名解析，支持主备DNS服务器和兜底机制
 */
export class HttpDNSModule {
  private networkConfig: NetworkBaseConfig

  constructor(networkConfig: NetworkBaseConfig) {
    this.networkConfig = networkConfig
  }

  /**
   * 检测字符串是否为域名格式
   * @param url 要检测的字符串
   * @returns 是否为域名格式
   */
  private isDomainName(url: string): boolean {
    // 去除端口号
    const urlWithoutPort = url.split(":")[0]

    // 检查是否为IP地址（IPv4）
    const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/

    if (ipv4Regex.test(urlWithoutPort)) {
      return false
    }

    // 检查是否为IPv6地址
    const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$|^::$/

    if (ipv6Regex.test(urlWithoutPort)) {
      return false
    }

    // 检查域名格式：包含点号，且不全是数字
    const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/

    return domainRegex.test(urlWithoutPort) && urlWithoutPort.includes(".")
  }

  /**
   * 使用IPC通信调用主进程DNS解析域名获取IP地址
   * @param domain 要解析的域名
   * @returns IP地址，解析失败返回原域名
   */
  private async resolveDomainToIP(domain: string): Promise<string> {
    try {
      console.log(`[HttpDNSModule] 开始解析域名: ${domain}`)

      // 检查是否在Electron环境中
      if (!window.__ELECTRON_CONTEXT_BRIDGE__?.resolveDomain) {
        console.warn(`[HttpDNSModule] Electron环境不可用，返回原域名: ${domain}`)

        return domain
      }

      // 通过IPC调用主进程的DNS解析
      const result = await window.__ELECTRON_CONTEXT_BRIDGE__.resolveDomain(domain)

      if (result.success && result.ip) {
        console.log(`[HttpDNSModule] 域名解析成功: ${domain} -> ${result.ip}`)

        return result.ip
      } else {
        console.warn(`[HttpDNSModule] 域名解析失败: ${domain}`, result.error || "未知错误")

        return domain
      }
    } catch (error) {
      console.error(`[HttpDNSModule] 域名解析异常: ${domain}`, error)

      return domain
    }
  }

  /**
   * 处理navList中的域名，将域名转换为IP地址
   * @param navList 导航列表
   * @returns 处理后的导航列表
   */
  private async processDomainToIP(navList: NavURLItem[]): Promise<NavURLItem[]> {
    const processedList: NavURLItem[] = []

    for (const item of navList) {
      if (this.isDomainName(item.url)) {
        console.log(`[HttpDNSModule] 检测到域名: ${item.url}`)
        const resolvedIP = await this.resolveDomainToIP(item.url)
        processedList.push({
          ...item,
          url: resolvedIP,
        })
      } else {
        processedList.push(item)
      }
    }

    return processedList
  }

  /**
   * 获取HTTP DNS解析结果
   * @param domain 要解析的域名
   * @returns DNS解析结果
   */
  public async getHttpDNS(): Promise<HTTOPDNSResult> {
    try {
      console.log(`[HttpDNSModule] 开始HTTP DNS解析`)
      const { mainBucketUrlTCPDNS, buckupBucketUrlTCPDNS } = this.networkConfig

      const promises = [mainBucketUrlTCPDNS, buckupBucketUrlTCPDNS].map((url, index) => this.resolveDNS(url, index + 1))
      const results = await Promise.allSettled(promises)
      console.log(`[HttpDNSModule] 结束HTTP DNS解析`, results)

      let DNSResultCode = 0

      const res = results.reduce<Record<string, NavURLItem>>((access, result, index) => {
        if (result.status === "fulfilled" && result.value.success) {
          const urls = result.value.ip.split(",")

          const httpDNSIndex = index

          // results 只能有两个, 第一个成功 为1 第二个成功 为2 ,都成功为3
          if (httpDNSIndex === 0) {
            DNSResultCode = DNSResultCode + 1
          } else if (httpDNSIndex === 1) {
            DNSResultCode = DNSResultCode + 2
          }

          if (urls.length) {
            urls.forEach((item, index) => {
              if (!access[item]) {
                // 主 1/2 备 3/4
                let navCode = index + 1

                if (httpDNSIndex === 1) {
                  navCode = navCode + 2
                }

                access[item] = { url: item.trim(), NDSCode: result.value.NDSCode, navCode }
              }
            })
          }
        }

        return access
      }, {})

      // 处理navList中的域名，将域名转换为IP地址
      const processedNavList = await this.processDomainToIP(Object.values(res))

      return {
        navList: processedNavList,
        DNSResultCode,
      }
    } catch (error) {
      console.error("[HttpDNSModule] HTTP DNS解析异常:", error)

      return {
        navList: [],
        DNSResultCode: 0,
      }
    }
  }

  /**
   * 解析DNS
   * @param url 域名
   * @returns DNS解析结果
   */
  private async resolveDNS(url: string, NDSCode: number): Promise<DNSItemResult> {
    try {
      const { ACCESS_KEY_ID, ACCESS_KEY_SECRET, ACCESS_KEY } = this.networkConfig
      const timestamp = Date.now()
      const ts = Math.floor(timestamp / 1000)
      const key = CryptoJS.SHA256(ACCESS_KEY_ID + ACCESS_KEY_SECRET + ts + url + ACCESS_KEY).toString()

      const query = {
        name: url,
        // IPv6 地址
        type: 28,
        short: true,
        uid: ACCESS_KEY_ID,
        ak: ACCESS_KEY,
        ts,
        key,
      }

      const resolveRes = await bizClient.system.aliyunResolveDns(query)

      if (resolveRes && resolveRes.data) {
        const value = ipv6ToString(resolveRes.data)

        if (value) {
          return {
            ip: value,
            getPathURL: url,
            NDSCode,
            success: true,
          }
        }
      }

      throw new Error(`DNS解析请求失败: ${url}`)
    } catch (error) {
      return {
        ip: "",
        getPathURL: url,
        NDSCode,
        success: false,
        error: error instanceof Error ? error.message : "DNS解析失败",
      }
    }
  }
}
