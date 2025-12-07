const { ipcMain } = require("electron")

const { localDB } = require("../currentUserLocalDB.cjs")

function minBingUsersFunction() {
  ipcMain.handle("upsertOneUser", async (event, { data }) => {
    return localDB.db.usersController.upsertOneUser(data)
  })
  ipcMain.handle("addManyUsers", async (event, { data }) => {
    return localDB.db.usersController.addManyUsers(data)
  })
  ipcMain.handle("updateManyUsers", async (event, { data }) => {
    return localDB.db.usersController.updateManyUsers(data)
  })
  ipcMain.handle("updateManyUserFields", async (event, { data, where }) => {
    return localDB.db.usersController.updateManyUserFields(data, where)
  })
  ipcMain.handle("getOneUser", async (event, { where, order }) => {
    return localDB.db.usersController.getOneUser(where, order)
  })
  ipcMain.handle("getAllUsers", async (event, { where, limit, order, includeIn }) => {
    return localDB.db.usersController.getAllUsers(where, limit, order, includeIn)
  })
  ipcMain.handle("getQueryAllUsers", async (event, queryParams) => {
    return localDB.db.usersController.getQueryAllUsers(queryParams)
  })
  ipcMain.handle("getUsersList", async (event, queryParams) => {
    return localDB.db.usersController.getUsersList(queryParams)
  })
  ipcMain.handle("getAllUserAndOnlineCount", async (event, params) => {
    return localDB.db.usersController.getAllUserAndOnlineCount(params)
  })
  ipcMain.handle("deleteManyUsers", async (event, { where }) => {
    return localDB.db.usersController.deleteManyUsers(where)
  })
}

module.exports = minBingUsersFunction
