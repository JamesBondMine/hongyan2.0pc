const { ipcMain } = require("electron")

const { localDB } = require("../currentUserLocalDB.cjs")

function minBingGroupChatMembersFunction() {
  ipcMain.handle("upsertOneGroupChatMember", async (event, { data }) => {
    return localDB.db.groupChatMembersController.upsertOneGroupChatMember(data)
  })
  ipcMain.handle("addManyGroupChatMembers", async (event, { data }) => {
    return localDB.db.groupChatMembersController.addManyGroupChatMembers(data)
  })
  ipcMain.handle("updateManyGroupChatMembers", async (event, { data, updateFields }) => {
    return localDB.db.groupChatMembersController.updateManyGroupChatMembers(data, updateFields)
  })
  ipcMain.handle("updateManyGroupChatMemberFields", async (event, { data, where }) => {
    return localDB.db.groupChatMembersController.updateManyGroupChatMemberFields(data, where)
  })
  ipcMain.handle("getOneGroupChatMember", async (event, { where, order }) => {
    return localDB.db.groupChatMembersController.getOneGroupChatMember(where, order)
  })
  ipcMain.handle("getAllGroupChatMembers", async (event, { where, limit, order }) => {
    return localDB.db.groupChatMembersController.getAllGroupChatMembers(where, limit, order)
  })
  ipcMain.handle("deleteManyGroupChatMembers", async (event, { where }) => {
    return localDB.db.groupChatMembersController.deleteManyGroupChatMembers(where)
  })
  ipcMain.handle("countGroupChatMembers", async (event, { where }) => {
    return localDB.db.groupChatMembersController.countGroupChatMembers(where)
  })
}

module.exports = minBingGroupChatMembersFunction
