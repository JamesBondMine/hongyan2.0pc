const { ipcMain } = require("electron")

const { localDB } = require("../currentUserLocalDB.cjs")

function minBingSyncTimeFunction() {
  ipcMain.handle("upsertOneSyncTime", (event, { data }) => {
    return localDB.db.syncTimeController.upsertOneSyncTime(data)
  })
  ipcMain.handle("getOneSyncTime", async (event, { where }) => {
    return localDB.db.syncTimeController.getOneSyncTime(where)
  })
  ipcMain.handle("deleteManySyncTimes", async (event, { where }) => {
    return localDB.db.syncTimeController.deleteManySyncTimes(where)
  })
  ipcMain.handle("resetSyncTime", (event) => {
    return localDB.db.syncTimeController.resetSyncTime()
  })
}

module.exports = minBingSyncTimeFunction
