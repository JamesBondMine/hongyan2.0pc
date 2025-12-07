const path = require("node:path")
const fs = require("node:fs")
const moment = require("moment")
const archiver = require("archiver")
const { app, ipcMain, dialog } = require("electron")
const log = require("electron-log")
const { isDevMode } = require("../consts.cjs")

// 配置日志保留天数
const LOG_RETENTION_DAYS = 7

// 清除旧日志
function cleanOldLogs(retentionDays = LOG_RETENTION_DAYS) {
  const logsDir = path.join(app.getPath("userData"), "logs")

  fs.readdir(logsDir, (err, files) => {
    if (err) return

    const cutoffDate = moment().subtract(retentionDays, "days")

    files.forEach((file) => {
      const match = file.match(/app-(\d{4}-\d{2}-\d{2})\.log/)
      const fullPath = path.join(logsDir, file)

      // 删除不符合命名规则或过期的文件
      if (!match) {
        // 删除不匹配格式的文件
        fs.unlink(fullPath, (err) => {
          if (err) {
            logError("[CleanLogsError]", `Failed to delete ${file}:`, err)
          }
        })
        return
      }

      // 检查日志日期是否在保留期内
      const logDate = moment(match[1], "YYYY-MM-DD")

      if (logDate.isBefore(cutoffDate, "day")) {
        // 删除过期日志
        fs.unlink(fullPath, (err) => {
          if (err) {
            logError("[CleanLogsError]", `Failed to delete ${file}:`, err)
          }
        })
      }
    })
  })
}

// 日志初始化
function initLogger() {
  // 日志初始化
  log.initialize({ preload: true })
  log.transports.file.level = "info"
  log.transports.file.maxSize = 0

  // 自定义路径
  log.transports.file.resolvePathFn = () => {
    const dateStr = moment().format("YYYY-MM-DD")
    return path.join(app.getPath("userData"), "logs", `app-${dateStr}.log`)
  }

  // 禁用默认控制台输出
  if (isDevMode) {
    log.transports.console.level = "error"
  } else {
    log.transports.console.level = false
  }

  Object.assign(console, log.functions)
}

// 打印日志
function logInfo(...params) {
  log.info(...params)
}

// 打印日志
function logError(...params) {
  log.error(...params)
}

// 导出日志并压缩日志
async function exportAndCompressLogs(options = {}) {
  const logsDir = path.join(app.getPath("userData"), "logs")

  // 解析日期范围（默认导出全部日志）
  const startDate = options.startDate ? moment(options.startDate) : moment().subtract(10, "years")
  const endDate = options.endDate ? moment(options.endDate) : moment().add(1, "day")

  try {
    // 获取所有日志文件
    const files = await fs.promises.readdir(logsDir)
    // 过滤符合条件的日志文件
    const logFiles = files.filter((file) => {
      const match = file.match(/app-(\d{4}-\d{2}-\d{2})\.log/)
      if (!match) return false
      const logDate = moment(match[1], "YYYY-MM-DD")
      return logDate.isBetween(startDate, endDate, "day", "[]") // 包含起止日期
    })

    if (logFiles.length === 0) return "empty"

    // 弹出保存对话框
    const { canceled, filePath: zipPath } = await dialog.showSaveDialog({
      title: "导出日志",
      defaultPath: `logs_${moment().format("YYYYMMDDHHmmss")}.zip`,
      filters: [{ name: "ZIP Files", extensions: ["zip"] }],
    })

    if (canceled || !zipPath) return "canceled"

    // 创建压缩流
    const output = fs.createWriteStream(zipPath)
    const archive = archiver("zip", { zlib: { level: 9 } })

    return new Promise((resolve, reject) => {
      output.on("close", () => resolve(zipPath))
      archive.on("error", reject)
      archive.pipe(output)

      // 添加文件到压缩包
      logFiles.forEach((file) => {
        const filePath = path.join(logsDir, file)
        archive.file(filePath, { name: file })
      })

      archive.finalize()
    })
  } catch (err) {
    logError("[ExportLogsError]", err)
    return "error"
  }
}

// 导出日志
async function handleExportLogs(event, options) {
  try {
    const exportRes = await exportAndCompressLogs(options)

    if (exportRes === "error") {
      return { success: false, message: "error" }
    }

    return { success: true, message: exportRes }
  } catch (err) {
    return { success: false, message: err }
  }
}

const handleLogInfo = (event, params) => {
  logInfo(...params)
}

const handleLogError = (event, params) => {
  logError(...params)
}

const registerLogs = () => {
  ipcMain.handle("exportLogs", handleExportLogs)
  ipcMain.on("logInfo", handleLogInfo)
  ipcMain.on("logError", handleLogError)
}

module.exports = { initLogger, registerLogs, logInfo, logError, cleanOldLogs }
