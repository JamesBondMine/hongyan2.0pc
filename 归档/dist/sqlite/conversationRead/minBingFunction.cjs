const { ipcMain } = require("electron")
const { localDB } = require("../currentUserLocalDB.cjs")

function minBingConversationReadFunction() {
  ipcMain.handle("getConversationReadByPaging", async (event, { data }) => {
    return localDB.db.conversationReadController.getConversationReadByPaging(data)
  })
  ipcMain.handle("upsertOneConversationRead", async (event, { data }) => {
    return localDB.db.conversationReadController.upsertOneConversationRead(data)
  })
}

module.exports = minBingConversationReadFunction
