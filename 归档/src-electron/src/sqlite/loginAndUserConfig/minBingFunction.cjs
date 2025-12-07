const { ipcMain } = require("electron")
const { localDB } = require("../currentUserLocalDB.cjs")

function minBingLoginAndUserConfigFunction() {
  ipcMain.handle("setLoginAndUserConfig", async (event, { data }) => {
    return localDB.loginAndUserConfig.setLoginAndUserConfig(data)
  })
  ipcMain.handle("getLoginAndUserConfig", async (event, { loginNetwork }) => {
    return localDB.loginAndUserConfig.getLoginAndUserConfig(loginNetwork)
  })
  ipcMain.handle("getLoginAndUserConfigAll", async (event, { loginNetwork }) => {
    return localDB.loginAndUserConfig.getLoginAndUserConfigAll(loginNetwork)
  })
  ipcMain.handle("deleteLoginAndUserConfig", async (event, { where }) => {
    return localDB.loginAndUserConfig.deleteLoginAndUserConfig(where)
  })
  ipcMain.handle("getLoginAndUserConfigLatest", async (event) => {
    return localDB.loginAndUserConfig.getLoginAndUserConfigLatest()
  })
  ipcMain.handle("dropLoginAndUserConfig", async (event) => {
    return localDB.loginAndUserConfig.dropLoginAndUserConfig()
  })
}

module.exports = minBingLoginAndUserConfigFunction
