const path = require("node:path")
const fs = require("node:fs")
const { BrowserWindow, session, globalShortcut, app } = require("electron")
const log = require("electron-log")
const { isDevMode } = require("./consts.cjs")
const pkg = require(isDevMode ? "../../package.json" : "./package.json")

function createChildWindow(props) {
  const { url, width, height, userAgent } = props

  // log.info(url)
  const childWindow = new BrowserWindow({
    width: width ? width : 800,
    height: height ? height : 600,
    show: false,
    webPreferences: {
      nodeIntegration: true,
      enableRemoteModule: true,
      backgroundThrottling: false,
    },
  })

  // Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148
  userAgent && session.defaultSession.setUserAgent(userAgent)

  childWindow.loadURL(url)

  childWindow.on("ready-to-show", () => {
    childWindow.show()
  })
}

// 界面窗口显示隐藏快捷键
function handleHideShortcut(win, shortcut, preValue) {
  preValue && globalShortcut.unregister(preValue)
  if (!shortcut) return
  const ret = globalShortcut.register(shortcut, () => {
    if (win.isMinimized()) {
      win.restore() // 还原窗口
    } else {
      win.minimize() // 最小化窗口到任务栏或托盘
    }
  })
  // if (!ret) {
  //   log.info("注册全局快捷键失败", ret)
  // }
}

// 快捷键激活开发者工具
function handleOpenToolkey(win) {
  // const ret = globalShortcut.register("CmdOrCtrl+Shift+T+L", () => {
  //
  // })
  win.webContents.openDevTools()
  // if (!ret) {
  //   log.info("注册全局快捷键失败", ret)
  // }
}

function handleSendMessageShortcut(win, shortcut) {
  // log.info("这里是发送消息")
  // 注册新的全局快捷键处理函数
  const ret = globalShortcut.register(shortcut, () => {
    win.webContents.send("test", { text: "你好" })
  })

  // if (!ret) {
  //   log.error("注册全局快捷键失败", ret)
  // }
}

const setBrowserWindowUserAgent = (mainWindow, tag) => {
  return mainWindow.webContents.setUserAgent(`${mainWindow.webContents.userAgent} ${tag}`)
}

function setBrowserWindowUserAgentVersion(mainWindow, tag = "AppVersion") {
  return setBrowserWindowUserAgent(mainWindow, tag + "/" + pkg.version)
}

// 禁用浏览器弹窗
function preventWindowAlert(mainWindow) {
  mainWindow.webContents.on("did-finish-load", () => {
    // mainWindow.webContents.executeJavaScript(`
    //     window.alert = function (content) {console.log(content)};
    //     window.confirm = function (...arg) {console.log(arg)};
    //   `)
  })
}

// 读取本地配置文件
function readLocalConfig() {
  const configPath = path.join(app.getPath("userData"), "config.json")

  try {
    // 检查文件是否存在
    if (!fs.existsSync(configPath)) return {}
    // 读取文件内容
    const rawData = fs.readFileSync(configPath)
    // 返回序列化结构
    return JSON.parse(rawData)
  } catch (err) {
    return {}
  }
}

module.exports = {
  handleHideShortcut,
  handleSendMessageShortcut,
  createChildWindow,
  handleOpenToolkey,
  setBrowserWindowUserAgent,
  preventWindowAlert,
  setBrowserWindowUserAgentVersion,
  readLocalConfig,
}
