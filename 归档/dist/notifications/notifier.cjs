const notifier = require("node-notifier")
const path = require("path")
const { exec } = require("child_process")
const { isDevMode } = require("../consts.cjs")
const pkg = require(isDevMode ? "../../../package.json" : "../package.json")
const Logger = require("./logger.cjs")

let mainWindow = null
let isInitialized = false
let logger = null

/**
 * 获取音频文件路径（考虑开发和生产环境）
 */
function getAudioPath() {
  if (isDevMode) {
    // 开发环境：直接使用相对路径
    return path.join(__dirname, "./NotificationMulti.wav")
  } else {
    // 生产环境：需要指向解压后的文件
    // 在打包后的应用中，解压的文件位于 app.asar.unpacked 目录
    const { app } = require("electron")
    const appPath = app.getAppPath()

    // 检查是否在 asar 包中
    if (appPath.includes("app.asar")) {
      // 替换 app.asar 为 app.asar.unpacked
      const unpackedPath = appPath.replace("app.asar", "app.asar.unpacked")
      return path.join(unpackedPath, "notifications", "NotificationMulti.wav")
    } else {
      // 直接使用应用路径
      return path.join(appPath, "notifications", "NotificationMulti.wav")
    }
  }
}

/**
 * 播放固定音频文件（仅 Windows）
 */
function playNotificationAudio() {
  if (process.platform !== "win32") {
    logger?.info("非 Windows 平台，跳过音频播放")
    return
  }

  try {
    const audioPath = getAudioPath()
    const { app } = require("electron")

    logger?.info("开始播放音频", {
      audioPath,
      platform: process.platform,
      appPath: app.getAppPath(),
      currentDir: __dirname,
      isDevMode,
    })

    // 检查音频文件是否存在
    const fs = require("fs")
    if (!fs.existsSync(audioPath)) {
      logger?.error("音频文件不存在", {
        audioPath,
        currentDir: __dirname,
        appPath: require("electron").app.getAppPath(),
        exists: fs.existsSync(audioPath),
      })
      return
    }

    logger?.info("音频文件存在，开始执行 PowerShell 命令")

    // 尝试多种音频播放方案
    const playAudio = (retryCount = 0) => {
      if (retryCount === 0) {
        // 方案1: PowerShell SoundPlayer
        const command = `powershell -Command "Add-Type -AssemblyName System.Windows.Forms; \$player = New-Object System.Media.SoundPlayer('${audioPath.replace(
          /\\/g,
          "\\\\",
        )}'); \$player.Play(); Start-Sleep -Milliseconds 2000; \$player.Stop(); \$player.Dispose()"`

        logger?.debug("PowerShell 命令", { command })

        exec(command, (error, stdout, stderr) => {
          if (error || stderr) {
            logger?.warn("PowerShell 方案失败，尝试备用方案", { error: error?.message, stderr })
            playAudio(1) // 重试备用方案
            return
          }
          if (stdout) {
            logger?.info("音频播放输出", { stdout })
          }
          logger?.info("PowerShell 音频播放完成")
        })
      } else if (retryCount === 1) {
        // 方案2: 使用 Windows 默认播放器
        const command = `rundll32 user32.dll,MessageBeep`

        logger?.debug("备用命令", { command })

        exec(command, (error, stdout, stderr) => {
          if (error) {
            logger?.error("备用方案也失败", { error: error.message })
            return
          }
          logger?.info("备用音频播放完成")
        })
      }
    }

    playAudio()
  } catch (error) {
    logger?.error("音频播放异常", { error: error.message, stack: error.stack })
  }
}

/**
 * 初始化通知器
 * @param {BrowserWindow} window - 主窗口实例
 */
function initNotifier(window) {
  if (isInitialized) {
    return
  }

  // 初始化日志器
  if (!logger) {
    logger = new Logger()
    logger.info("通知器日志初始化完成", { logFile: logger.getLogFilePath() })
  }

  mainWindow = window
  isInitialized = true

  // 初始化 node-notifier 点击事件监听
  notifier.on("click", () => {
    // 点击通知时激活窗口
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show()
      mainWindow.focus()
    }
  })

  logger?.info("通知器初始化完成", {
    platform: process.platform,
    isDevMode,
    currentDir: __dirname,
  })
}

/**
 * 发送系统通知
 * @param {Object} options - 通知选项
 * @param {string} options.title - 通知标题
 * @param {string} options.content - 通知内容
 * @param {string} [options.icon] - 通知图标路径
 * @param {string} [options.sound] - 通知声音（Windows 下会被忽略）
 * @param {boolean} [options.wait=false] - 是否等待用户响应
 * @param {number} [options.timeout=1500] - 通知超时时间(毫秒)
 * @param {string} [options.appID] - 应用ID
 */
function sendNotification(options) {
  if (!isInitialized) {
    logger?.warn("通知器未初始化，请先调用 initNotifier")
    return
  }

  const { title, content, icon, sound, wait = false, timeout = 1500, appID = pkg.productName } = options

  // 如果没有提供图标，使用默认图标
  let iconPath = icon
  if (!iconPath) {
    if (process.platform === "darwin") {
      iconPath = path.join(__dirname, isDevMode ? "../../icons/icon.icns" : "./icon.icns")
    } else {
      iconPath = path.join(__dirname, isDevMode ? "../../icons/icon.ico" : "./icon.ico")
    }
  }

  // 构建通知选项
  const notificationOptions = {
    title: title,
    message: content,
    icon: iconPath,
    wait: wait,
    timeout: timeout,
    appID: appID,
  }

  // Windows 平台特殊处理
  if (process.platform === "win32") {
    // Windows 下静音 node-notifier，使用自定义音频
    notificationOptions.sound = false
  } else {
    // 其他平台使用原有声音设置
    notificationOptions.sound = sound || "Funk"
  }

  // 发送通知
  notifier.notify(notificationOptions)

  // Windows 平台播放固定音频
  if (process.platform === "win32") {
    logger?.info("Windows 平台，准备播放自定义音频")
    playNotificationAudio()
  } else {
    logger?.info("非 Windows 平台，使用默认通知声音")
  }
}

/**
 * 关闭所有通知
 */
function closeNotification() {
  if (isInitialized) {
    notifier.removeAllListeners()
    console.log("所有通知已关闭")
  }
}

/**
 * 发送简单通知的快捷方法
 * @param {string} title - 通知标题
 * @param {string} content - 通知内容
 */
function sendSimpleNotification(title, content) {
  sendNotification({
    title,
    content,
  })
}

/**
 * 发送消息通知的快捷方法
 * @param {string} sender - 发送者名称
 * @param {string} message - 消息内容
 */
function sendMessageNotification(sender, message) {
  sendNotification({
    title: `新消息 - ${sender}`,
    content: message,
    timeout: 3000,
  })
}

module.exports = {
  initNotifier,
  sendNotification,
  closeNotification,
  sendSimpleNotification,
  sendMessageNotification,
}
