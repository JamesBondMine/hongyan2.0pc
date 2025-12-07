const { ipcMain } = require("electron")
const { localDB } = require("../currentUserLocalDB.cjs")

function minBingConversationsFunction() {
  ipcMain.handle("upsertOneConversation", async (event, { data }) => {
    return localDB.db.conversationsController.upsertOneConversation(data)
  })
  ipcMain.handle("addConversationsMany", async (event, { data }) => {
    return localDB.db.conversationsController.addConversationsMany(data)
  })
  ipcMain.handle("updateConversationsMany", async (event, { data }) => {
    return localDB.db.conversationsController.updateConversationsMany(data)
  })
  ipcMain.handle("deleteConversationsMany", async (event, { data }) => {
    return localDB.db.conversationsController.deleteConversationsMany(data)
  })
  ipcMain.handle("getConversationsAll", async (event) => {
    return localDB.db.conversationsController.getConversationsAll()
  })
  ipcMain.handle("getConversationsCount", async (event) => {
    return localDB.db.conversationsController.getConversationsCount()
  })
  ipcMain.handle("getConversations", async (event, { data }) => {
    return localDB.db.conversationsController.getConversations(data)
  })
  ipcMain.handle("getConversationsByType", async (event, { data }) => {
    return localDB.db.conversationsController.getConversationsByType(data)
  })
  ipcMain.handle("getConversationsLatestUpdateTime", async (event) => {
    return localDB.db.conversationsController.getConversationsLatestUpdateTime()
  })
  ipcMain.handle("getConversationsById", async (event, { id }) => {
    return localDB.db.conversationsController.getConversationsById(id)
  })
}

module.exports = minBingConversationsFunction
