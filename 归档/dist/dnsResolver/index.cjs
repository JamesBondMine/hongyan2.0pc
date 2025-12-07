const dns = require("dns")
const { promisify } = require("util")

// 将dns方法转换为Promise版本
const resolve4Async = promisify(dns.resolve4)
const lookupAsync = promisify(dns.lookup)

/**
 * DNS解析服务
 */
class DNSResolverService {
  /**
   * 解析域名获取IP地址
   * @param {string} domain 要解析的域名
   * @returns {Promise<{success: boolean, ip?: string, error?: string}>}
   */
  async resolveDomain(domain) {
    try {
      console.log(`[DNSResolverService] 开始解析域名: ${domain}`)

      // 分离域名和端口
      const parts = domain.split(":")
      const domainOnly = parts[0]
      const port = parts[1] || ""

      let ip = null

      try {
        // 首先尝试使用 dns.resolve4 获取IPv4地址
        const addresses = await resolve4Async(domainOnly)
        if (addresses && addresses.length > 0) {
          ip = addresses[0]
          console.log(`[DNSResolverService] resolve4解析成功: ${domainOnly} -> ${ip}`)
        }
      } catch (resolve4Error) {
        console.warn(`[DNSResolverService] resolve4解析失败，尝试lookup: ${domainOnly}`, resolve4Error.message)

        try {
          // 如果resolve4失败，使用dns.lookup作为兜底
          const result = await lookupAsync(domainOnly, { family: 4 })
          ip = result.address
          console.log(`[DNSResolverService] lookup解析成功: ${domainOnly} -> ${ip}`)
        } catch (lookupError) {
          console.error(`[DNSResolverService] lookup解析也失败: ${domainOnly}`, lookupError.message)
          throw new Error(`DNS解析失败: ${lookupError.message}`)
        }
      }

      if (!ip) {
        throw new Error("未找到IPv4地址")
      }

      // 重新组装带端口的结果
      const result = port ? `${ip}:${port}` : ip
      console.log(`[DNSResolverService] 域名解析完成: ${domain} -> ${result}`)

      return {
        success: true,
        ip: result,
      }
    } catch (error) {
      console.error(`[DNSResolverService] 域名解析异常: ${domain}`, error)
      return {
        success: false,
        error: error.message || "DNS解析失败",
      }
    }
  }

  /**
   * 批量解析域名
   * @param {string[]} domains 要解析的域名数组
   * @returns {Promise<{success: boolean, results: Array<{domain: string, ip: string, success: boolean, error?: string}>}>}
   */
  async resolveDomains(domains) {
    try {
      console.log(`[DNSResolverService] 开始批量解析域名:`, domains)

      const promises = domains.map(async (domain) => {
        const result = await this.resolveDomain(domain)
        return {
          domain,
          ip: result.success ? result.ip : domain, // 失败时返回原域名
          success: result.success,
          error: result.error,
        }
      })

      const results = await Promise.all(promises)

      console.log(`[DNSResolverService] 批量域名解析完成`)

      return {
        success: true,
        results,
      }
    } catch (error) {
      console.error(`[DNSResolverService] 批量域名解析异常:`, error)
      return {
        success: false,
        results: [],
        error: error.message || "批量DNS解析失败",
      }
    }
  }
}

module.exports = DNSResolverService
