const { ipcMain } = require("electron")
const { localDB } = require("../currentUserLocalDB.cjs")

function minBingSensitiveFunction() {
  ipcMain.handle("addSensitiveMany", async (event, { data }) => {
    return localDB.db.sensitiveController.addSensitiveMany(data)
  })
  ipcMain.handle("updateSensitiveMany", async (event, { data }) => {
    return localDB.db.sensitiveController.updateSensitiveMany(data)
  })
  ipcMain.handle("deleteSensitiveMany", async (event, { data }) => {
    return localDB.db.sensitiveController.deleteSensitiveMany(data)
  })
  ipcMain.handle("getSensitiveAll", async (event) => {
    return localDB.db.sensitiveController.getSensitiveAll()
  })
  ipcMain.handle("getSensitiveLatestUpdateTime", async (event) => {
    return localDB.db.sensitiveController.getSensitiveLatestUpdateTime()
  })
}

module.exports = minBingSensitiveFunction
