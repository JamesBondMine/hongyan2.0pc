const { ipcMain } = require("electron")

const { localDB } = require("../currentUserLocalDB.cjs")

function minBingFriendGroupsFunction() {
  // 插入或更新一条分组
  ipcMain.handle("upsertOneFriendGroup", async (event, { data }) => {
    return localDB.db.friendGroupsController.upsertOneFriendGroup(data)
  })

  // 批量添加分组
  ipcMain.handle("addManyFriendGroups", async (event, { data }) => {
    return localDB.db.friendGroupsController.addManyFriendGroups(data)
  })

  // 批量更新分组
  ipcMain.handle("updateManyFriendGroups", async (event, { data }) => {
    return localDB.db.friendGroupsController.updateManyFriendGroups(data)
  })

  // 批量更新字段
  ipcMain.handle("updateManyFriendGroupFields", async (event, { data, where }) => {
    return localDB.db.friendGroupsController.updateManyFriendGroupFields(data, where)
  })

  // 查询单个分组
  ipcMain.handle("getOneFriendGroup", async (event, { where, order }) => {
    return localDB.db.friendGroupsController.getOneFriendGroup(where, order)
  })

  // 查询全部分组
  ipcMain.handle("getAllFriendGroups", async (event, { where, limit, order }) => {
    return localDB.db.friendGroupsController.getAllFriendGroups(where, limit, order)
  })

  // 查询最近更新时间
  ipcMain.handle("getFriendGroupLatestUpdateTime", async (event, { where }) => {
    return localDB.db.friendGroupsController.getFriendGroupLatestUpdateTime(where)
  })

  // 删除分组
  ipcMain.handle("deleteManyFriendGroups", async (event, { where }) => {
    return localDB.db.friendGroupsController.deleteManyFriendGroups(where)
  })

  // 清空所有分组
  ipcMain.handle("deleteAllFriendGroups", async (event) => {
    return localDB.db.friendGroupsController.deleteAllFriendGroups()
  })

  // 统计分组数量
  ipcMain.handle("countFriendGroups", async (event, { where }) => {
    return localDB.db.friendGroupsController.countFriendGroups(where)
  })
}

module.exports = minBingFriendGroupsFunction
