const { ipcMain } = require("electron")
const { localDB } = require("../currentUserLocalDB.cjs")

function minBingCurrentUserConfigFunction() {
  ipcMain.handle("setCurrentUserConfig", async (event, { data }) => {
    return localDB.currentUserConfigController.setUserConfig(data)
  })
  ipcMain.handle("getCurrentUserConfig", async (event, { userId }) => {
    return localDB.currentUserConfigController.getUserConfig(userId)
  })
}
module.exports = minBingCurrentUserConfigFunction
