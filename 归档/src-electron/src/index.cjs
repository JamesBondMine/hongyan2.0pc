const fs = require("node:fs")
const path = require("node:path")
const { pipeline } = require("node:stream/promises")
const fsp = require("node:fs/promises")
const https = require("node:https")
const { app, BrowserWindow, ipcMain, Menu, shell, globalShortcut, dialog, clipboard, nativeImage } = require("electron")
const { exec } = require("child_process")
const { fileURLToPath } = require("node:url")
const { isOnline } = require("qiao-is-online")
const crypto = require("crypto")
const os = require("os")
const axios = require("axios")
const { isDevMode } = require("./consts.cjs")
const getMenus = require("./menus.cjs")
const pkg = require(isDevMode ? "../../package.json" : "./package.json")
const { createChildWindow, handleHideShortcut, handleOpenToolkey, readLocalConfig } = require("./utils.cjs")
const { minBindDBFunction } = require("./sqlite/minBindFunction.cjs")
const { systemConfigFunction } = require("./sqlite/systemConfig.cjs")
const { registerFileCache } = require("./localFileCache/index.cjs")
const { preventWindowAlert, setBrowserWindowUserAgentVersion } = require("./utils.cjs")
const { registerReUpload } = require("./reUpload/index.cjs")
const { initLogger, registerLogs, cleanOldLogs, logInfo, logError } = require("./logger/index.cjs")
const { enableSystemProxy, disableSystemProxy, getProxyConfig } = require("./proxyConfig.cjs")
const { initNotifier, sendNotification } = require("./notifications/index.cjs")
const { registerUserConfigHandlers } = require("./userConfig/controller.cjs")
const { registerDNSResolverHandlers } = require("./dnsResolver/controller.cjs")

let win
// 所有子窗口
let childWindows = {}

// 初始化日志模块
initLogger()
// 清除旧日志
cleanOldLogs()

// ==================== 崩溃监控开始 ====================
// 记录应用启动信息
logInfo("[AppStart]", {
  version: pkg.version,
  platform: process.platform,
  arch: process.arch,
  nodeVersion: process.versions.node,
  electronVersion: process.versions.electron,
  chromeVersion: process.versions.chrome,
  timestamp: new Date().toISOString(),
})

// 监听主进程未捕获的异常
process.on("uncaughtException", (error) => {
  const errorInfo = {
    message: error.message,
    stack: error.stack,
    name: error.name,
    timestamp: new Date().toISOString(),
  }
  logError("[MainProcess-UncaughtException]", errorInfo)
  console.error("主进程未捕获异常:", error)

  // 通过 IPC 发送到渲染进程，由渲染进程上报到 Sentry
  if (win && !win.isDestroyed()) {
    win.webContents.send("main-process-error", {
      errorType: "uncaughtException",
      processType: "main",
      ...errorInfo,
    })
  }
})

// 监听主进程未处理的 Promise rejection
process.on("unhandledRejection", (reason, promise) => {
  const errorInfo = {
    reason: reason,
    reasonString: String(reason),
    stack: reason?.stack || "No stack trace",
    timestamp: new Date().toISOString(),
  }
  logError("[MainProcess-UnhandledRejection]", errorInfo)
  console.error("主进程未处理的 Promise rejection:", reason)

  // 通过 IPC 发送到渲染进程，由渲染进程上报到 Sentry
  if (win && !win.isDestroyed()) {
    win.webContents.send("main-process-error", {
      errorType: "unhandledRejection",
      processType: "main",
      message: String(reason),
      ...errorInfo,
    })
  }
})

// 监听子进程崩溃（GPU进程、插件进程等）
app.on("child-process-gone", (event, details) => {
  const errorInfo = {
    type: details.type,
    reason: details.reason,
    exitCode: details.exitCode,
    serviceName: details.serviceName || "unknown",
    name: details.name || "unknown",
    timestamp: new Date().toISOString(),
  }
  logError("[ChildProcess-Gone]", errorInfo)
  console.error("子进程崩溃:", details)

  // 通过 IPC 发送到渲染进程，由渲染进程上报到 Sentry
  if (win && !win.isDestroyed()) {
    win.webContents.send("main-process-error", {
      errorType: "childProcessGone",
      processType: details.type,
      message: `子进程崩溃: ${details.type} - ${details.reason}`,
      level: "error",
      ...errorInfo,
    })
  }
})

// 监听应用即将退出
app.on("before-quit", () => {
  logInfo("[AppQuit]", {
    timestamp: new Date().toISOString(),
    reason: "Application is about to quit",
  })
})
// ==================== 崩溃监控结束 ====================

app.commandLine.appendSwitch("ignore-certificate-errors")

app.on("certificate-error", (event, webContents, url, error, certificate, callback) => {
  event.preventDefault()
  callback(true)
})

// 注册应用退出时注销全局快捷键
app.on("will-quit", () => {
  globalShortcut.unregisterAll()
})

app.on("window-all-closed", () => {
  app.quit()
})

app.on("web-contents-created", (event, contents) => {
  if (contents.getType() === "webview") {
    contents.setWindowOpenHandler(({ url }) => {
      contents.loadURL(url)
      return { action: "deny" }
    })
  }
})

// 创建窗口
async function createWindow() {
  win = new BrowserWindow({
    title: pkg.productName,
    // minHeight: 600,
    // minWidth: isDevMode ? 1280 : 1024,
    // height: 768,
    // width: isDevMode ? 1280 : 1024,
    width: 320,
    height: 580,
    resizable: false,
    titleBarStyle: "default",
    titleBarOverlay: false,
    frame: false,
    show: false,
    fullscreenable: true,
    hasShadow: true,
    webPreferences: {
      partition: crypto.randomUUID(),
      webSecurity: false, // 临时解决跨域方案，关闭浏览器的安全检查
      preload: path.resolve(__dirname, "./preload.js"),
      backgroundThrottling: false,
      webviewTag: true,
    },
  })

  // 读取本地配置
  const localConfig = readLocalConfig()

  // 加载开发者工具
  if (isDevMode || (localConfig && localConfig.openDevTools)) {
    win.webContents.openDevTools({
      mode: "undocked",
    })
  }

  // 加载开发者工具
  if (isDevMode) {
    win.loadURL("http://localhost:1420")
  } else {
    win.loadURL(`file://${path.resolve(__dirname, "./index.html")}`)
  }
  const ses = win.webContents.session
  try {
    await ses.setProxy({ proxyRules: "" })
  } catch (e) {
    console.log("代理设置失败:", e)
  }

  ipcMain.handle("enableSystemProxy", () => {
    enableSystemProxy(ses)
  })
  ipcMain.handle("disableSystemProxy", () => {
    disableSystemProxy(ses)
  })

  win.on("ready-to-show", () => {
    win.show()
    // 初始化通知器
    initNotifier(win)
  })

  // 窗口焦点时，关闭闪烁
  win.on("focus", () => {
    win.flashFrame(false)
  })

  // 当控制台窗口关闭时，将其设置为 null
  win.on("closed", () => {
    win = null
  })

  // ==================== 渲染进程崩溃监控 ====================
  // 监听渲染进程无响应
  win.webContents.on("unresponsive", () => {
    const errorInfo = {
      timestamp: new Date().toISOString(),
      windowTitle: win.getTitle(),
      url: win.webContents.getURL(),
      processId: win.webContents.getOSProcessId(),
      platform: process.platform,
      version: pkg.version,
    }

    logError("[RenderProcess-Unresponsive]", errorInfo)
    console.error("渲染进程无响应:", errorInfo)

    // 尝试通过 IPC 发送（可能失败，因为渲染进程无响应）
    try {
      win.webContents.send("main-process-error", {
        errorType: "renderProcessUnresponsive",
        processType: "renderer",
        message: "渲染进程无响应",
        level: "warning",
        ...errorInfo,
      })
    } catch (e) {
      console.error("发送渲染进程无响应消息失败:", e)
    }

    // 弹窗提示用户
    dialog
      .showMessageBox(win, {
        type: "warning",
        title: "应用无响应",
        message: "应用程序未响应，是否等待？",
        buttons: ["等待", "重新加载", "关闭应用"],
        defaultId: 0,
        cancelId: 0,
      })
      .then(({ response }) => {
        logInfo("[RenderProcess-Unresponsive-UserChoice]", { choice: response })
        if (response === 1) {
          // 重新加载
          win.webContents.reload()
        } else if (response === 2) {
          // 关闭应用
          app.quit()
        }
      })
  })

  // 监听渲染进程恢复响应
  win.webContents.on("responsive", () => {
    logInfo("[RenderProcess-Responsive]", {
      timestamp: new Date().toISOString(),
      windowTitle: win.getTitle(),
      message: "渲染进程已恢复响应",
    })
    console.log("渲染进程已恢复响应")
  })

  // 监听渲染进程崩溃
  win.webContents.on("render-process-gone", (event, details) => {
    const errorInfo = {
      reason: details.reason,
      exitCode: details.exitCode,
      timestamp: new Date().toISOString(),
      windowTitle: win.getTitle(),
      url: win.webContents.getURL(),
      processId: win.webContents.getOSProcessId(),
      platform: process.platform,
      version: pkg.version,
    }

    logError("[RenderProcess-Crashed]", errorInfo)
    console.error("渲染进程崩溃:", errorInfo)
  })
  // ==================== 渲染进程崩溃监控结束 ====================

  // 注入版本号
  setBrowserWindowUserAgentVersion(win)
  // 禁用浏览器弹窗
  preventWindowAlert(win)
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(getMenus())
  // 创建窗口
  createWindow()
  // 获取当前会话的默认请求上下文
  const ses = win.webContents.session

  // 配置自签名证书
  ses.setCertificateVerifyProc((request, callback) => {
    callback(0) // 0 表示验证通过
  })

  // Mac点击x号最小化到程序坞
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })

  app.on("login", async (event, webContents, request, authInfo, callback) => {
    // 阻止默认的认证对话框弹出 (如果你想自己处理)
    event.preventDefault()
    console.log("=>(index.cjs:177) authInfo", authInfo)

    // 检查这是否是你的代理服务器请求的认证
    // 以及 authInfo.isProxy 是否为 true

    if (authInfo.isProxy) {
      console.log("需要代理身份验证, 提供凭证……")
      const proxyConfig = await getProxyConfig()
      console.log("代理凭证", proxyConfig)

      if (proxyConfig && proxyConfig.username && proxyConfig.password) {
        // 在这里提供你的代理用户名和密码

        const encodedUsername = encodeURIComponent(proxyConfig.username)
        const encodedPassword = encodeURIComponent(proxyConfig.password)
        callback(encodedUsername, encodedPassword)
        return
      }
    }
    // 如果不是预期的代理认证，或者不是代理认证，可以选择取消
    console.log("代理 不处理")
    callback() // 不提供用户名密码，取消认证
  })

  // 处理全局渲染进程崩溃事件（补充监听）
  app.on("render-process-gone", (event, webContents, details) => {
    const errorInfo = {
      reason: details.reason,
      exitCode: details.exitCode,
      timestamp: new Date().toISOString(),
      platform: process.platform,
      version: pkg.version,
    }

    logError("[App-RenderProcessGone]", errorInfo)
    console.error("应用级渲染进程崩溃:", errorInfo)

    dialog
      .showMessageBox({
        type: "error",
        title: "应用崩溃",
        message: "应用程序崩溃，请关闭应用后重新启动。",
        detail: `崩溃原因: ${details.reason}\n退出码: ${details.exitCode}`,
        buttons: ["关闭应用", "尝试重新加载"],
        cancelId: -1,
      })
      .then(({ response }) => {
        logInfo("[App-RenderProcessGone-UserChoice]", { choice: response })
        if (response === 0) {
          app.quit()
        } else if (response === 1 && win && !win.isDestroyed()) {
          win.webContents.reload()
        }
      })
  })

  // 动态调整窗口
  ipcMain.handle("resizeMaxWindow", (event, arg) => {
    win.setResizable(true)
    win.setBounds({
      width: isDevMode ? 1280 : 1024,
      height: 768,
    })
    win.center()
    setTimeout(() => {
      win.setMinimumSize(320, 580)
    })
  })

  ipcMain.handle("resizeMinWindow", (event, arg) => {
    const { width } = win.getBounds()
    if (width === 320) {
      return
    }

    win.setMinimumSize(320, 580)
    win.setResizable(false)
    win.setBounds({
      width: 320,
      height: 580,
    })
    win.center()
  })

  // frame: false 模式下，设置窗口移动通信 event
  ipcMain.on("moveWindow", (event, { movementY, movementX }) => {
    const [x, y] = win.getPosition()
    win.setPosition(x + movementX, y + movementY)
  })

  ipcMain.on("minimize", () => win.minimize())
  let lastBounds = win.getBounds()
  ipcMain.on("toggleMaxmimize", () => {
    if (win.isNormal()) {
      lastBounds = win.getBounds()
      win.maximize()
    } else {
      win.restore()
      // 异步处理，解决windows下尺寸偏大问题
      const timer = setTimeout(() => {
        win.setBounds(lastBounds, true)
        timer && clearTimeout(timer)
      })
    }
  })

  ipcMain.on("openLocalFile", async (event, { localPath, localPathWithoutFileName }) => {
    if (localPath) {
      const error = await shell.openPath(localPath)
      if (error) {
        shell.openPath(localPathWithoutFileName)
      }
    }
  })

  let configPath = app.getAppPath().substring(0, app.getAppPath().length - 8)
  // 写入消息json文件
  ipcMain.on("writeFile", (event, { folderPath, filePath, fileContent }) => {
    fs.mkdir(`${configPath}/${folderPath}`, { recursive: true }, (err) => {
      if (err) {
        // console.error("Error creating folder:", err)
      } else {
        // console.log("Folder created successfully")
        // 要写入的文件路径
        // console.log(filePath, "filePath")
        const newFilePath = path.join(`${configPath}/${folderPath}`, filePath)
        // console.log(newFilePath, "filePath")
        // 写入文件
        fs.writeFile(newFilePath, fileContent, (err) => {
          if (err) {
            // console.error("Error writing file:", err)
            event.sender.send("write-file-error", err)
          } else {
            // console.log("File written successfully")
            event.sender.send("write-file-success")
          }
        })
      }
    })
  })

  // 根据当前用户ID 获取文件信息
  ipcMain.on("readFileById", (event, { corporateNumber, userId }) => {
    // 根据用户ID构建文件路径${userId}.txt
    const filePath = path.join(
      app.getAppPath().substring(0, app.getAppPath().length - 8),
      `/userMessageData/${corporateNumber}/${userId}.json`,
    )
    // 读取文件内容
    fs.readFile(filePath, "utf8", (err, data) => {
      // console.log(data, "文件信息读取到！")
      if (!data) return
      if (err) {
        // console.error("Error reading file:", err)
        event.reply("fileContent", { error: "File not found" })
      } else {
        event.reply("fileContent", { content: data })
      }
    })
  })

  // 获取mac地址
  const interfaces = os.networkInterfaces()
  ipcMain.on("getMac", (event, { mac }) => {
    for (const interfaceName in interfaces) {
      const interfaceDetails = interfaces[interfaceName]

      for (const detail of interfaceDetails) {
        if (!detail.internal && detail.mac && detail.mac !== "00:00:00:00:00:00") {
          event.sender.send("sendmac", { content: `${detail.mac}:${interfaceName}:${detail.address}` })
          return
        }
      }
    }
  })

  ipcMain.on("notifier", (event, { title, content }) => {
    // 使用新的通知函数
    sendNotification({
      title: title,
      content: content,
    })
  })

  ipcMain.on("openUrl", (event, { url }) => {
    shell.openExternal(url)
  })

  ipcMain.on("hideHotkey", (event, { action, shortcut, preValue }) => {
    switch (action) {
      case "hide":
        handleHideShortcut(win, shortcut, preValue)
      default:
      // log.info("Unknown action:", action)
    }
  })

  // 根据未读数，修改桌面图标
  ipcMain.on("showUnread", (event, { unread, isFlashFrame }) => {
    // const isWinFocus = win.getFocusedWindow?.()
    if (process.platform === "darwin") {
      let badge = unread ? String(unread) : ""

      if (unread > 99) {
        badge = "99+"
      }
      app.dock.setBadge(badge)
    } else {
      if (isFlashFrame) {
        win.flashFrame(true)
      }
    }
  })

  // 注册快捷键
  ipcMain.on("opentoolkey", (event) => {
    handleOpenToolkey(win)
  })

  ipcMain.on("createChildWindow", (event, { url, width, height }) => {
    createChildWindow({ url, width, height })
  })

  // ipcMain.handle("downloadLocalURL", async(() => {

  // }))
  ipcMain.handle("copyCacheFile", async (_evt, payload) => {
    const url = payload.url
    if (!url) throw new Error("缺少下载链接")

    // 先让用户选保存路径（只弹一次）
    const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    const defaultName =
      payload.suggestedName ??
      (url.startsWith("file://")
        ? decodeURIComponent(new URL(url).pathname.split("/").pop() || "download")
        : path.basename(url) || "download")

    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      defaultPath: path.join(app.getPath("downloads"), defaultName),
    })
    if (canceled || !filePath) return { canceled: true }

    // 保存：file:// / 绝对路径 → 复制；blob: → 写入 data
    if (url.startsWith("file://") || /^[a-zA-Z]:[\\/]/.test(url) || url.startsWith("/") || /^\\\\/.test(url)) {
      const srcPath = url.startsWith("file://") ? fileURLToPath(url) : url
      await fsp.copyFile(srcPath, filePath)
      return { canceled: false, filePath }
    }

    if (url.startsWith("blob:")) {
      if (!payload.data) throw new Error("blob: 需要 data(ArrayBuffer)")
      await fsp.writeFile(filePath, Buffer.from(payload.data))
      return { canceled: false, filePath }
    }

    // 理论上走不到（渲染前已用 isLocalUrl 过滤）
    throw new Error("非缓存文件")
  })

  const downloadOverrides = new Map()
  ipcMain.handle("downloadURL", async (_evt, payload) => {
    console.log("======== Electron downloadURL 被调用 ========")
    console.log("payload:", payload)

    const url = payload?.url
    if (!url) {
      console.error("错误：缺少下载链接")
      throw new Error("缺少下载链接")
    }
    console.log("下载URL:", url)

    const targetWindow = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    if (!targetWindow) {
      console.error("错误：无法找到可用窗口")
      throw new Error("无法找到可用窗口来发起下载")
    }
    console.log("目标窗口已找到")

    let chosenPath = payload?.savePath
    if (!chosenPath) {
      const defaultFileName = payload?.filename ?? ""
      console.log("默认文件名:", defaultFileName)

      const defaultPath =
        defaultFileName.length > 0 ? path.join(app.getPath("downloads"), defaultFileName) : app.getPath("downloads")
      console.log("默认保存路径:", defaultPath)
      console.log("显示保存对话框...")

      const { canceled, filePath } = await dialog.showSaveDialog(targetWindow, {
        defaultPath: defaultPath || undefined,
      })

      console.log("保存对话框结果 - canceled:", canceled, "filePath:", filePath)

      if (canceled || !filePath) {
        console.log("用户取消了保存或未选择文件路径，下载终止")
        return
      }
      chosenPath = filePath
    }

    console.log("最终选择的保存路径:", chosenPath)

    // 如果提供了 dataBase64，直接写入文件
    if (payload?.dataBase64) {
      console.log("检测到 Base64 数据，直接写入文件")
      console.log("Base64 字符串长度:", payload.dataBase64.length, "字符")

      try {
        // 将 Base64 解码为 Buffer
        const buffer = Buffer.from(payload.dataBase64, "base64")
        console.log("解码后数据大小:", buffer.length, "字节")

        fs.writeFileSync(chosenPath, buffer)
        console.log("✓ 文件写入成功:", chosenPath)
        console.log("======== Electron downloadURL 调用结束（直接写入） ========")
        return { success: true, path: chosenPath }
      } catch (error) {
        console.error("✗ 文件写入失败:", error)
        console.log("======== Electron downloadURL 调用结束（写入失败） ========")
        throw new Error(`文件写入失败: ${error.message}`)
      }
    }

    // 如果是 blob URL，无法使用 webContents.downloadURL
    if (url.startsWith("blob:")) {
      console.error("错误：无法直接下载 blob URL，需要提供 data 参数")
      throw new Error("无法下载 blob URL：请在渲染进程中先将 blob 转换为 ArrayBuffer")
    }

    const dlId = crypto.randomUUID()
    console.log("生成下载ID:", dlId)

    const u = new URL(url)
    u.searchParams.set("dlId", dlId)

    const overrideConfig = {
      fileName: payload?.filename ?? path.basename(chosenPath),
      savePath: chosenPath,
    }
    console.log("下载覆盖配置:", overrideConfig)

    downloadOverrides.set(dlId, overrideConfig)
    console.log("下载配置已设置到 Map 中，开始调用 webContents.downloadURL")
    console.log("最终下载URL（带dlId）:", u.toString())

    targetWindow.webContents.downloadURL(u.toString())
    console.log("webContents.downloadURL 已调用")
    console.log("======== Electron downloadURL 调用结束 ========")
  })

  // 创建一个子窗口
  ipcMain.on("createChildWindows", (event, params) => {
    // 窗口 id
    const windowId = `${params.uniqueId}_${params.deepLength}_${params.msgId}`

    // console.log(windowId, "params")

    // 如果已存在子窗口,调出显示
    if (childWindows[windowId]) {
      return childWindows[windowId].show()
    }

    const data = {
      id: params.uniqueId,
      msgId: params.msgId,
      currentUserId: params.currentUserId,
      modalTitle: params.modalTitle,
      title: params.title,
      config: params.config,
      messageList: params.messageList,
      deepLength: params.deepLength,
      loadUrl: params.url,
    }

    Menu.setApplicationMenu(getMenus())
    let newWindow = new BrowserWindow({
      title: params.title,
      width: params.width,
      height: params.height,
      useContentSize: true,
      // parent: win,
      // titleBarStyle: "default",
      titleBarOverlay: false,
      frame: false,
      webPreferences: {
        partition: windowId,
        preload: path.resolve(__dirname, "./childPreload.cjs"),
        nodeIntegration: true, // 启用 Node.js 集成，以便使用自定义标题栏的 HTML 和 JavaScript 功能。
        contextIsolation: true, // 如果不需要安全沙箱，可以禁用它以简化自定义标题栏的实现。
        nodeIntegrationInSubFrames: true,
        backgroundThrottling: false,
        webSecurity: false, // 临时解决跨域方案，关闭浏览器的安全检查
      },
    })
    newWindow.webContents.send("dataCode", data)
    newWindow.loadURL(params.url)
    newWindow.show()

    // 存储当前位置信息
    newWindow.lastBounds = newWindow.getBounds()

    // 关闭窗口
    newWindow.on("closed", () => {
      delete childWindows[windowId]
      newWindow = null
    })

    // 缓存窗口
    childWindows[windowId] = newWindow
  })

  // 子窗口切换全屏
  ipcMain.on("toggleMaxmimizeChild", (event, params) => {
    const windowId = `${params.uniqueId}_${params.deepLength}_${params.msgId}`

    if (!childWindows[windowId]) return

    const currentWindow = childWindows[windowId]

    if (currentWindow.isNormal()) {
      currentWindow.lastBounds = currentWindow.getBounds()
      currentWindow.maximize()
    } else {
      currentWindow.setBounds(currentWindow.lastBounds, true)
      currentWindow.restore()
    }
  })

  // 子窗口最小化
  ipcMain.on("minimizeChild", (event, params) => {
    const windowId = `${params.uniqueId}_${params.deepLength}_${params.msgId}`

    if (childWindows[windowId]) {
      childWindows[windowId].minimize()
    }
  })

  const targetWindow = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]

  targetWindow.webContents.session.on("will-download", (event, item) => {
    console.log("======== will-download 事件触发 ========")
    const urlChain = item.getURLChain()
    console.log("URL链:", urlChain)
    let override

    for (const u of item.getURLChain()) {
      const id = new URL(u).searchParams.get("dlId")
      if (id && downloadOverrides.has(id)) {
        override = downloadOverrides.get(id)
        downloadOverrides.delete(id)
        console.log("找到下载覆盖配置:", override)
        break
      }
    }

    const saveFileName = override?.fileName ?? item.getFilename()
    const savePath = override?.savePath ?? path.join(app.getPath("downloads"), saveFileName)
    item.setSavePath(savePath)

    item.on("updated", (_, state) => {
      if (state === "interrupted") {
        console.log("下载被中断，可继续尝试")
      } else if (state === "progressing" && !item.isPaused()) {
        console.log(`下载进度：${item.getReceivedBytes()} / ${item.getTotalBytes()} 字节`)
      }
    })

    item.once("done", (_, state) => {
      console.log("======== 下载完成事件 ========")
      console.log("下载状态:", state)
      console.log("保存路径:", savePath)
      if (state === "completed") {
        console.log(`✓ 下载完成，文件保存到：${savePath}`)
      } else {
        console.log(`✗ 下载失败，状态：${state}`)
      }
      console.log("==============================")
    })
  })

  // 获取当前操作系统
  const platform = os.platform()
  ipcMain.on("getPlatform", async (event) => {
    //systemPlatform: 4.win 5.macintel
    if (platform === "darwin") {
      exec("sysctl -n machdep.cpu.brand_string", (error, stdout, stderr) => {
        if (error) {
          console.error(`执行命令时出错: ${error.message}`)
          return
        }
        if (stderr) {
          console.error(`命令执行出错: ${stderr}`)
          return
        }
        console.log(`CPU 信息: ${stdout}`)
        // 判断是否是 M 芯片 0 是 intel 1是 M系列
        if (stdout.includes("Apple M1") || stdout.includes("Apple M2") || stdout.includes("Apple M3")) {
          event.sender.send("CPUPlatform", { stdout: `Apple M1_${stdout}` })
          event.sender.send("sendPlatform", { systemPlatform: 5, chip: 1 })
        } else {
          event.sender.send("CPUPlatform", { stdout: `Apple intel_${stdout}` })
          event.sender.send("sendPlatform", { systemPlatform: 5, chip: 0 })
        }
      })
    } else {
      event.sender.send("CPUPlatform", { stdout: "WINDOW" })
      event.sender.send("sendPlatform", { systemPlatform: 4 })
    }
  })
  // 监听来自渲染进程的消息，处理下载和安装逻辑
  ipcMain.on("startDownload", (event, { storeUrl, versionNumber }) => {
    axios({
      method: "GET",
      url: storeUrl,
      responseType: "stream",
      timeout: 60000,
      httpsAgent: new https.Agent({ rejectUnauthorized: false }),
    })
      .then((downloadRes) => {
        // 设置下载保存路径
        const filePath =
          platform === "darwin"
            ? path.join(app.getPath("downloads"), `${pkg.productName}${versionNumber}_.dmg`)
            : path.join(os.homedir(), `${pkg.productName}${versionNumber}_.exe`)
        // 创建写入流
        const writer = fs.createWriteStream(filePath)
        // 发送下载中状态
        event.sender.send("downloadEnd", { done: filePath })
        // 从响应中获取数据并保存到文件，处理完毕后关闭流
        pipeline(downloadRes.data, writer)
          .then(() => {
            downloadRes.data = null
            // 下载完成后提示用户安装更新
            dialog
              .showMessageBox({
                type: "info",
                message: "更新已经下载完成，是否立即安装并重启应用？",
                buttons: ["是", "否"],
                cancelId: -1,
              })
              .then(({ response }) => {
                if (response === 0) {
                  // 用户选择安装更新，开始安装并重启应用
                  shell.openPath(filePath)
                  app.quit()
                }
              })
          })
          .catch((err) => {
            // 下载过程中出现错误
            dialog.showErrorBox("下载错误", `写入文件失败: ${err.message}`)
          })
      })
      .catch((err) => {
        // 下载过程中出现错误
        dialog.showErrorBox("下载错误", `下载过程中出现错误: ${err.message}`)
      })
  })

  ipcMain.on("requestNetworkStatus", async (event) => {
    // 在这里获取网络状态
    try {
      const online = await isOnline()
      // 将获取的网络状态发送给渲染进程
      event.sender.send("networkStatus", online)
    } catch (error) {
      event.sender.send("networkStatus", online)
    }
  })

  // 新版强制更新，点击退出程序
  ipcMain.on("closeApp", () => {
    app.quit() // 关闭应用程序
  })

  // ==================== 崩溃测试功能 ====================
  // 测试渲染进程崩溃（接收来自渲染进程的崩溃测试请求）
  ipcMain.on("test-crash", (event, testType) => {
    logInfo("[CrashTest-Start]", {
      testType: testType || "unknown",
      timestamp: new Date().toISOString(),
    })
    console.log("收到崩溃测试请求:", testType)

    // 记录测试开始
    event.sender.send("crash-test-started", { testType })
  })

  // 记录渲染进程的错误信息
  ipcMain.on("renderer-error", (event, errorInfo) => {
    const fullErrorInfo = {
      ...errorInfo,
      timestamp: new Date().toISOString(),
    }
    logError("[RendererError]", fullErrorInfo)
    console.error("渲染进程错误:", errorInfo)
  })
  // ==================== 崩溃测试功能结束 ===================="

  // 在主进程中加入绑定数据库操作相关函数
  minBindDBFunction()
  // 关于系统配置相关操作
  systemConfigFunction()
  // register本地文件缓存
  registerFileCache()
  // 媒体类消息重发自动上传
  registerReUpload()
  // 日志操作相关
  registerLogs()
  // 用户配置相关操作
  registerUserConfigHandlers()
  // DNS解析相关操作
  registerDNSResolverHandlers()

  setInterval(checkNetworkStatus, 2000) // 每5秒检查一次网络连接状态
  async function checkNetworkStatus() {
    try {
      const online = await isOnline()
      // console.log(online, "online--")
      win.webContents.send("networkStatusResponse", online) // 发送网络连接状态到渲染进程
      // if (online === "online") {
      //   console.log("网络已连接")
      //   // 这里执行网络已连接的相关操作
      // } else {
      //   console.log("网络已断开")
      //   // 这里执行网络已断开的相关操作
      // }
    } catch (error) {
      console.error("检测网络状态时出现错误:", error)
      win.webContents.send("networkStatusResponse", "error")
      // 在这里可以进行错误处理，比如显示错误信息给用户或者执行其他相关操作
    }
  }
})

// 图片复制到剪贴板处理器（同步版本，保持兼容性）
ipcMain.handle("copyImageToClipboard", async (event, filePath) => {
  try {
    console.log("开始复制图片到剪贴板")
    if (!filePath) {
      throw new Error("文件路径不能为空")
    }

    // 检查文件是否存在
    if (!fs.existsSync(filePath)) {
      throw new Error(`文件不存在: ${filePath}`)
    }

    console.log("开始读取图片文件")
    // 读取图片文件并创建 nativeImage
    const image = nativeImage.createFromPath(filePath)

    if (image.isEmpty()) {
      throw new Error("无法读取图片文件或文件格式不支持")
    }

    console.log("开始写入图片文件")
    // 将图片复制到剪贴板
    clipboard.writeImage(image)

    console.log("图片已成功复制到剪贴板")
    return { success: true, message: "图片已复制到剪贴板" }
  } catch (error) {
    console.error("复制图片到剪贴板失败:", error)
    return { success: false, message: error.message }
  }
})

// 优化的异步图片复制到剪贴板处理器
ipcMain.handle("copyImageToClipboardAsync", async (event, filePath) => {
  return new Promise((resolve) => {
    // 使用 setImmediate 确保异步执行，避免阻塞主进程
    setImmediate(async () => {
      try {
        console.log("开始异步复制图片到剪贴板", filePath)

        if (!filePath) {
          throw new Error("文件路径不能为空")
        }

        // // 异步检查文件是否存在
        // const fileExists = await new Promise((resolve) => {
        //   fs.access(filePath, fs.constants.F_OK, (err) => {
        //     resolve(!err)
        //   })
        // })
        //
        // if (!fileExists) {
        //   throw new Error(`文件不存在: ${filePath}`)
        // }
        //
        console.log("开始异步读取图片文件")

        // 异步读取图片文件
        // const imageBuffer = await new Promise((resolve, reject) => {
        //   fs.readFile(filePath, (err, data) => {
        //     if (err) {
        //       reject(err)
        //     } else {
        //       resolve(data)
        //     }
        //   })
        // })

        // 创建 nativeImage
        const image = nativeImage.createFromPath(filePath)

        if (image.isEmpty()) {
          throw new Error("无法读取图片文件或文件格式不支持")
        }

        console.log("开始异步写入剪贴板")

        // 异步写入剪贴板（使用 setImmediate 避免阻塞）
        await new Promise((resolve) => {
          setImmediate(() => {
            clipboard.writeImage(image)
            resolve()
          })
        })

        console.log("图片复制成功 (Electron 主进程)")
        resolve({ success: true, message: "图片已异步复制到剪贴板" })
      } catch (error) {
        console.error("异步复制图片到剪贴板失败:", error)
        resolve({ success: false, message: error.message })
      }
    })
  })
})
