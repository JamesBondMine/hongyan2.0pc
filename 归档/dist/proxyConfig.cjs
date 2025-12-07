const http = require("http")
const { localDB } = require("./sqlite/currentUserLocalDB.cjs")
const fs = require("fs")
const path = require("path")
const { app } = require("electron")
const { SocksClient } = require("socks")

// 创建日志目录和文件
const logDir = path.join(app.getPath("userData"), "logs")
const logFile = path.join(logDir, "proxy.log")

// 确保日志目录存在
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true })
}

// 日志写入函数
function writeLog(message) {
  const timestamp = new Date().toISOString()
  const logMessage = `[${timestamp}] ${message}\n`

  // 写入日志文件
  fs.appendFile(logFile, logMessage, (err) => {
    if (err) console.error("写入日志失败:", err)
  })

  // 同时在控制台输出（开发环境）
  console.log(message)
}

async function saveProxyConfig(data) {
  try {
    if (data) {
      localDB.systemConfigController.upsertOneSystemConfig({
        loginNetwork: "proxyConfigData",
        configOption: "proxyConfigData",
        configVal: JSON.stringify(data),
      })
    }

    return true
  } catch (error) {
    console.error("保存代理配置失败:", error)
    return Promise.reject(error)
  }
}

async function getProxyConfig() {
  try {
    const res = await localDB.systemConfigController.getOneSystemConfig({
      loginNetwork: "proxyConfigData",
      configOption: "proxyConfigData",
    })
    if (res) {
      return JSON.parse(res)
    }
    return null
  } catch (error) {
    console.error("获取代理配置失败:", error)
    return null
  }
}

async function enableSystemProxy(ses) {
  console.log("代理开始:")

  const proxyConfig = await getProxyConfig()
  if (!proxyConfig) {
    console.log("代理终止: 没有找到代理配置")
    return false
  }

  if (proxyConfig.proxyType === "PROXY_UN") {
    console.log("使用系统代理")
    await ses.setProxy({ mode: "system" })
    return true
  }

  // 验证必要的字段
  if (!proxyConfig.path || !proxyConfig.port) {
    console.log("代理配置缺少必要字段")
    return false
  }

  let proxyRules = ""
  let authenticatedProxyUrl = `${proxyConfig.path}:${proxyConfig.port}`

  if (proxyConfig.proxyType === "PROXY_HTTP") {
    proxyRules = `${authenticatedProxyUrl}`
  } else if (proxyConfig.proxyType === "PROXY_SOCKS5") {
    proxyRules = `socks5://${authenticatedProxyUrl}`
  }

  try {
    console.log("代理设置开始:", proxyRules)
    // 使用更明确的代理设置
    await ses.setProxy({
      mode: "fixed_servers",
      proxyRules,
    })
    console.log("代理设置成功:", proxyRules)

    return true
  } catch (e) {
    console.log("代理设置失败:", proxyRules, e)
    return false
  }
}

async function disableSystemProxy(ses) {
  try {
    await ses.setProxy({
      mode: "direct", // 使用 direct 模式而不是空字符串
    })
    console.log("代理关闭成功")
    return true
  } catch (e) {
    console.log("代理关闭失败:", e)
    return false
  }
}

// 错误消息映射
const ERROR_MESSAGES = {
  ECONNREFUSED: "无法连接到代理服务器，请检查代理地址和端口是否正确",
  ETIMEDOUT: "连接代理服务器超时，请检查网络连接",
  ECONNRESET: "代理服务器连接被重置，可能是代理服务器不稳定",
  EPROTO: "SSL/TLS 协议错误，可能是代理类型配置错误",
}

// 构建代理 URL
function buildProxyUrl(proxyConfig) {
  if (!proxyConfig || !proxyConfig.proxyType) {
    throw new Error("代理配置无效或缺失")
  }

  let proxyUrl = ""
  if (proxyConfig.proxyType === "PROXY_HTTP") {
    proxyUrl = `http://`
  } else if (proxyConfig.proxyType === "PROXY_SOCKS5") {
    proxyUrl = `socks5://`
  } else {
    throw new Error(`不支持的代理类型: ${proxyConfig.proxyType}`)
  }

  if (proxyConfig.username && proxyConfig.password) {
    const encodedUsername = encodeURIComponent(proxyConfig.username)
    const encodedPassword = encodeURIComponent(proxyConfig.password)
    proxyUrl += `${encodedUsername}:${encodedPassword}@`
  }

  proxyUrl += `${proxyConfig.path}:${proxyConfig.port}`

  return proxyUrl
}

// 处理请求错误
function handleRequestError(error, proxyType) {
  const errorMessage = ERROR_MESSAGES[error.code] || error.message
  writeLog(`${proxyType} 代理测试出错: ${errorMessage}`)
}

// 测试 HTTP 代理
function testHttpProxy(proxyConfig) {
  return new Promise((resolve) => {
    writeLog("开始发送 HTTP 代理测试请求...")

    const proxyUrl = buildProxyUrl(proxyConfig)
    const url = new URL(proxyUrl)

    const options = {
      host: url.hostname,
      port: url.port,
      path: "http://www.baidu.com",
      method: "GET",
      timeout: 5000,
      headers: {
        "User-Agent": "Mozilla/5.0",
        Host: "www.baidu.com",
      },
    }

    // 如果有认证信息，添加到请求头
    if (url.username && url.password) {
      const auth = Buffer.from(`${url.username}:${url.password}`).toString("base64")
      options.headers["Proxy-Authorization"] = `Basic ${auth}`
    }

    const request = http.request(options, (response) => {
      writeLog("收到响应，状态码:" + response.statusCode)
      if (response.statusCode === 200) {
        writeLog("HTTP 代理测试成功: 成功通过代理访问目标网站")
        request.destroy()
        resolve(true)
      } else {
        writeLog("HTTP 代理测试失败: 状态码" + response.statusCode)
        request.destroy()
        resolve(false)
      }
    })

    request.on("error", (error) => {
      handleRequestError(error, "HTTP")
      request.destroy()
      resolve(false)
    })

    request.setTimeout(5000, () => {
      writeLog("HTTP 代理测试超时: 5秒内未收到响应，请检查代理服务器是否正常工作")
      request.destroy()
      resolve(false)
    })

    request.on("socket", (socket) => {
      socket.setTimeout(8000)
      socket.on("timeout", () => {
        writeLog("HTTP 代理测试超时: 3秒内未建立连接，请检查代理服务器地址和端口是否正确")
        request.destroy()
        resolve(false)
      })
    })

    request.end()
  })
}

// 测试 SOCKS5 代理
function testSocks5Proxy(proxyConfig) {
  return new Promise((resolve) => {
    writeLog("开始发送 SOCKS5 代理测试请求...")

    const proxyUrl = buildProxyUrl(proxyConfig)
    const url = new URL(proxyUrl)

    const options = {
      proxy: {
        host: url.hostname,
        port: parseInt(url.port),
        type: 5,
        userId: url.username || undefined,
        password: url.password || undefined,
      },
      command: "connect",
      destination: {
        host: "www.baidu.com",
        port: 80,
      },
      timeout: 5000,
    }

    SocksClient.createConnection(options)
      .then((info) => {
        writeLog("SOCKS5 代理连接成功")
        const request = http.request(
          {
            host: "www.baidu.com",
            port: 80,
            method: "GET",
            path: "/",
            headers: {
              "User-Agent": "Mozilla/5.0",
              Host: "www.baidu.com",
            },
            createConnection: () => info.socket,
          },
          (response) => {
            writeLog("收到响应，状态码:" + response.statusCode)
            if (response.statusCode === 200) {
              writeLog("SOCKS5 代理测试成功: 成功通过代理访问目标网站")
              request.destroy()
              resolve(true)
            } else {
              writeLog("SOCKS5 代理测试失败: 状态码" + response.statusCode)
              request.destroy()
              resolve(false)
            }
          },
        )

        request.on("error", (error) => {
          handleRequestError(error, "SOCKS5")
          request.destroy()
          resolve(false)
        })

        request.setTimeout(5000, () => {
          writeLog("SOCKS5 代理测试超时: 5秒内未收到响应")
          request.destroy()
          resolve(false)
        })

        request.end()
      })
      .catch((error) => {
        handleRequestError(error, "SOCKS5")
        resolve(false)
      })
  })
}

async function testProxy(proxyConfig) {
  try {
    writeLog("开始测试代理配置:" + JSON.stringify(proxyConfig, null, 2))

    const proxyUrl = buildProxyUrl(proxyConfig)
    writeLog("构建的代理 URL:" + proxyUrl)

    if (proxyConfig.proxyType === "PROXY_HTTP") {
      return await testHttpProxy(proxyConfig)
    } else if (proxyConfig.proxyType === "PROXY_SOCKS5") {
      return await testSocks5Proxy(proxyConfig)
    }

    return false
  } catch (error) {
    writeLog("代理测试失败:" + error.message)
    return false
  }
}

module.exports = {
  saveProxyConfig,
  getProxyConfig,
  enableSystemProxy,
  disableSystemProxy,
  testProxy,
}
