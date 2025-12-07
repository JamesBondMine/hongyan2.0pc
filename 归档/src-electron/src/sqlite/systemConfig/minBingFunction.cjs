const { ipcMain } = require("electron")

const { localDB } = require("../currentUserLocalDB.cjs")

function minBingSystemConfigFunction() {
  ipcMain.handle("upsertOneSystemConfig", (event, { data }) => {
    return localDB.systemConfigController.upsertOneSystemConfig(data)
  })
  ipcMain.handle("getOneSystemConfig", async (event, { where }) => {
    return localDB.systemConfigController.getOneSystemConfig(where)
  })
  ipcMain.handle("dropSystemConfig", async (event) => {
    return localDB.systemConfigController.dropSystemConfig()
  })
}

module.exports = minBingSystemConfigFunction
