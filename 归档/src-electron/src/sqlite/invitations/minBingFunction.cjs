const { ipcMain } = require("electron")

const { localDB } = require("../currentUserLocalDB.cjs")

function minBingInvitationsFunction() {
  ipcMain.handle("upsertOneInvitation", (event, { data }) => {
    return localDB.db.invitationsController.upsertOneInvitation(data)
  })
  ipcMain.handle("addManyInvitations", (event, { data }) => {
    return localDB.db.invitationsController.addManyInvitations(data)
  })
  ipcMain.handle("updateManyInvitations", (event, { data }) => {
    return localDB.db.invitationsController.updateManyInvitations(data)
  })
  ipcMain.handle("updateManyInvitationFields", (event, { data, where }) => {
    return localDB.db.invitationsController.updateManyInvitationFields(data, where)
  })
  ipcMain.handle("getOneInvitation", (event, { where, order }) => {
    return localDB.db.invitationsController.getOneInvitation(where, order)
  })
  ipcMain.handle("getAllInvitations", (event, { where, limit, order }) => {
    return localDB.db.invitationsController.getAllInvitations(where, limit, order)
  })
  ipcMain.handle("deleteManyInvitations", (event, { where }) => {
    return localDB.db.invitationsController.deleteManyInvitations(where)
  })
  ipcMain.handle("countInvitations", (event, { where }) => {
    return localDB.db.invitationsController.countInvitations(where)
  })
}

module.exports = minBingInvitationsFunction
