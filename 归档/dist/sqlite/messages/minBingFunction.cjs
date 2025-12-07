const { ipcMain } = require("electron")
const { localDB } = require("../currentUserLocalDB.cjs")

function minBingMessagesFunction() {
  ipcMain.handle("addMessagesMany", async (event, { data }) => {
    return localDB.db.messagesController.addMessagesMany(data)
  })
  ipcMain.handle("addOneMessage", async (event, { data }) => {
    return localDB.db.messagesController.addOneMessage(data)
  })
  ipcMain.handle("updateMessagesMany", async (event, { data }) => {
    return localDB.db.messagesController.updateMessagesMany(data)
  })
  ipcMain.handle("deleteMessagesMany", async (event, { data }) => {
    return localDB.db.messagesController.deleteMessagesMany(data)
  })
  ipcMain.handle("deleteMessagesByConversationId", async (event, { data }) => {
    return localDB.db.messagesController.deleteMessagesByConversationId(data)
  })
  ipcMain.handle("deleteMessagesByFromUserId", async (event, { data }) => {
    return localDB.db.messagesController.deleteMessagesByFromUserId(data)
  })
  ipcMain.handle("getMessagesByConversationId", async (event, { data }) => {
    return localDB.db.messagesController.getMessagesByConversationId(data)
  })
  ipcMain.handle("deleteMessagesByConversationIdAndFromUserId", async (event, { data }) => {
    return localDB.db.messagesController.deleteMessagesByConversationIdAndFromUserId(data)
  })
  ipcMain.handle("getLastMessageByConversationId", async (event, { data }) => {
    return localDB.db.messagesController.getLastMessageByConversationId(data)
  })
  ipcMain.handle("getMessageById", async (event, { id }) => {
    return localDB.db.messagesController.getMessageById(id)
  })
  ipcMain.handle("getMessagesByKeyword", async (event, { data }) => {
    return localDB.db.messagesController.getMessagesByKeyword(data)
  })
  ipcMain.handle("queryMessagesByKeywordWithPage", async (event, { data }) => {
    return localDB.db.messagesController.queryMessagesByKeywordWithPage(data)
  })
}

module.exports = minBingMessagesFunction
