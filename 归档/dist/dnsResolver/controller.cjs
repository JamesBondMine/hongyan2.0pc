const { ipcMain } = require("electron")
const DNSResolverService = require("./index.cjs")

// 创建DNS解析服务实例
const dnsResolverService = new DNSResolverService()

/**
 * 注册DNS解析相关的 IPC 处理函数
 */
function registerDNSResolverHandlers() {
  // 单个域名解析
  ipcMain.handle("resolveDomain", async (event, domain) => {
    try {
      if (!domain || typeof domain !== "string") {
        return {
          success: false,
          error: "域名参数无效",
        }
      }

      return await dnsResolverService.resolveDomain(domain)
    } catch (error) {
      console.error("[DNS Controller] 域名解析处理异常:", error)
      return {
        success: false,
        error: error.message || "DNS解析处理失败",
      }
    }
  })

  // 批量域名解析
  ipcMain.handle("resolveDomains", async (event, domains) => {
    try {
      if (!Array.isArray(domains)) {
        return {
          success: false,
          error: "域名列表参数无效",
        }
      }

      return await dnsResolverService.resolveDomains(domains)
    } catch (error) {
      console.error("[DNS Controller] 批量域名解析处理异常:", error)
      return {
        success: false,
        error: error.message || "批量DNS解析处理失败",
      }
    }
  })

  console.log("[DNS Controller] DNS解析IPC处理函数已注册")
}

module.exports = {
  registerDNSResolverHandlers,
}
