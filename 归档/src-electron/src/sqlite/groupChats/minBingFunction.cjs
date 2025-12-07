const { ipcMain } = require("electron")

const { localDB } = require("../currentUserLocalDB.cjs")

function minBingGroupChatsFunction() {
  ipcMain.handle("upsertOneGroupChat", async (event, { data }) => {
    return localDB.db.groupChatsController.upsertOneGroupChat(data)
  })
  ipcMain.handle("addManyGroupChats", async (event, { data }) => {
    return localDB.db.groupChatsController.addManyGroupChats(data)
  })
  ipcMain.handle("updateManyGroupChats", async (event, { data, updateFields }) => {
    return localDB.db.groupChatsController.updateManyGroupChats(data, updateFields)
  })
  ipcMain.handle("updateManyGroupChatFields", async (event, { data, where }) => {
    return localDB.db.groupChatsController.updateManyGroupChatFields(data, where)
  })
  ipcMain.handle("getOneGroupChat", async (event, { where, order }) => {
    return localDB.db.groupChatsController.getOneGroupChat(where, order)
  })
  ipcMain.handle("getAllGroupChats", async (event, { where, limit, order }) => {
    return localDB.db.groupChatsController.getAllGroupChats(where, limit, order)
  })
  ipcMain.handle("deleteManyGroupChats", async (event, { where }) => {
    return localDB.db.groupChatsController.deleteManyGroupChats(where)
  })
  ipcMain.handle("getQueryGroupChats", async (event, queryParams) => {
    return localDB.db.groupChatsController.getQueryGroupChats(queryParams)
  })
}

module.exports = minBingGroupChatsFunction
