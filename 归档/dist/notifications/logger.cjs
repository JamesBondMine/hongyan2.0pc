const fs = require("fs")
const path = require("path")
const { app } = require("electron")

/**
 * 日志工具类
 */
class Logger {
  constructor() {
    this.logDir = this.getLogDirectory()
    this.logFile = path.join(this.logDir, "notification-debug.log")
    this.ensureLogDirectory()
  }

  /**
   * 获取日志目录
   */
  getLogDirectory() {
    if (process.env.NODE_ENV === "development") {
      // 开发环境：使用项目根目录
      return path.join(__dirname, "../../../logs")
    } else {
      // 生产环境：使用用户数据目录
      return path.join(app.getPath("userData"), "logs")
    }
  }

  /**
   * 确保日志目录存在
   */
  ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true })
    }
  }

  /**
   * 写入日志
   */
  log(level, message, data = null) {
    const timestamp = new Date().toISOString()
    let logMessage = `[${timestamp}] [${level}] ${message}`

    if (data) {
      logMessage += ` | Data: ${JSON.stringify(data, null, 2)}`
    }

    logMessage += "\n"

    try {
      fs.appendFileSync(this.logFile, logMessage)
    } catch (error) {
      // 如果写入失败，尝试输出到控制台
      console.error("日志写入失败:", error)
      console.log(logMessage)
    }
  }

  /**
   * 信息日志
   */
  info(message, data = null) {
    this.log("INFO", message, data)
  }

  /**
   * 错误日志
   */
  error(message, data = null) {
    this.log("ERROR", message, data)
  }

  /**
   * 警告日志
   */
  warn(message, data = null) {
    this.log("WARN", message, data)
  }

  /**
   * 调试日志
   */
  debug(message, data = null) {
    this.log("DEBUG", message, data)
  }

  /**
   * 获取日志文件路径
   */
  getLogFilePath() {
    return this.logFile
  }

  /**
   * 清理旧日志
   */
  cleanOldLogs() {
    try {
      const files = fs.readdirSync(this.logDir)
      const now = Date.now()
      const maxAge = 7 * 24 * 60 * 60 * 1000 // 7天

      files.forEach((file) => {
        if (file.endsWith(".log")) {
          const filePath = path.join(this.logDir, file)
          const stats = fs.statSync(filePath)

          if (now - stats.mtime.getTime() > maxAge) {
            fs.unlinkSync(filePath)
            this.info(`删除旧日志文件: ${file}`)
          }
        }
      })
    } catch (error) {
      this.error("清理旧日志失败:", error)
    }
  }
}

module.exports = Logger
