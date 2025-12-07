const { ipcMain } = require("electron")
const { localDB } = require("../currentUserLocalDB.cjs")

function minBingQueueTaskFunction() {
  ipcMain.handle("getAllQueueTask", (event, { data }) => {
    return localDB.db.queueTaskController.getAllQueueTask(data)
  })
  ipcMain.handle("upsertOneQueueTask", (event, { data }) => {
    return localDB.db.queueTaskController.upsertOneQueueTask(data)
  })
  ipcMain.handle("deleteManyQueueTask", (event, { data }) => {
    return localDB.db.queueTaskController.deleteManyQueueTask(data)
  })
  ipcMain.handle("resetQueueTask", (event) => {
    return localDB.db.queueTaskController.resetQueueTask()
  })
}

module.exports = minBingQueueTaskFunction
