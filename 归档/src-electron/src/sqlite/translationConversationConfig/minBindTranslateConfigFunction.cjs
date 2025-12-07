const { ipcMain } = require("electron")
const { localDB } = require("../currentUserLocalDB.cjs")

// 主进程注册的翻译配置触发函数
function minBindTranslateConfigFunction() {
  ipcMain.handle("setTranslateConfig", async (event, { data }) => {
    return localDB.db.translateConfigDB.setTranslateConfig(data)
  })
  ipcMain.handle("getTranslateConfig", async (event, { dialogId }) => {
    return localDB.db.translateConfigDB.getTranslateConfig(dialogId)
  })
}

module.exports = minBindTranslateConfigFunction
