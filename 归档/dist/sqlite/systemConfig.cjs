const { ipcMain, app } = require("electron")
const { readLocalConfig } = require("../utils.cjs")
const { saveProxyConfig, getProxyConfig, testProxy } = require("../proxyConfig.cjs")

function systemConfigFunction() {
  ipcMain.handle("getSystemLanguag", async (event) => {
    return { content: app.getSystemLocale() || app.getLocale() }
  })

  // 获取本地自定义配置文件
  ipcMain.handle("getLocalConfig", () => {
    return readLocalConfig()
  })

  ipcMain.handle("getProxyConfig", () => {
    return getProxyConfig()
  })
  ipcMain.handle("saveProxyConfig", (event, config) => {
    saveProxyConfig(config)
  })
  ipcMain.handle("testProxy", (event, config) => {
    return testProxy(config)
  })
}

module.exports = { systemConfigFunction }
