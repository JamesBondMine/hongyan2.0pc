const { ipcMain } = require("electron")

const { localDB } = require("./currentUserLocalDB.cjs")
const minBingCurrentUserConfigFunction = require("./currentUserConfig/minBingFunction.cjs")
const minBingLoginAndUserConfigFunction = require("./loginAndUserConfig/minBingFunction.cjs")
const minBingSystemConfigFunction = require("./systemConfig/minBingFunction.cjs")
const minBingSensitiveFunction = require("./sensitive/minBingFunction.cjs")
const minBindTranslateConfigFunction = require("./translationConversationConfig/minBindTranslateConfigFunction.cjs")
const minBingUsersFunction = require("./users/minBingFunction.cjs")
const minBingInvitationsFunction = require("./invitations/minBingFunction.cjs")
const minBingConversationsFunction = require("./conversations/minBingFunction.cjs")
const minBingGroupChatsFunction = require("./groupChats/minBingFunction.cjs")
const minBingGoupChatMembersFunction = require("./groupChatMembers/minBingFunction.cjs")
const minBingMessagesFunction = require("./messages/minBingFunction.cjs")
const minBingSyncTimeFunction = require("./syncTime/minBingFunction.cjs")
const minBingConversationReadFunction = require("./conversationRead/minBingFunction.cjs")
const minBingQueueTaskFunction = require("./queueTask/minBingFunction.cjs")
const minBingFriendGroupsFunction = require("./friendGroups/minBingFunction.cjs")

function minBindDBFunction() {
  ipcMain.on("openCurrentUserDB", (event, { name }) => {
    localDB.init(name)
  })
  ipcMain.on("openLoginAndUserConfigDB", (event) => {
    localDB.currentLoginUserConfigDBInit()
  })
  // 清空本地数据
  ipcMain.handle("clearLocalDBCache", (event) => {
    return localDB.db.clearLocalDBCache()
  })
  // 关闭数据库连接
  ipcMain.handle("closeLocalDBConnection", (event) => {
    return localDB.db.closeLocalDBConnection()
  })
  // 清空登录用户数据
  ipcMain.handle("clearLoginAndUserDBCache", (event) => {
    return localDB.clearLoginAndUserDBCache()
  })

  // 通用配置
  minBingSystemConfigFunction()
  // 翻译配置
  minBindTranslateConfigFunction()
  // 登陆配置
  minBingLoginAndUserConfigFunction()
  minBingCurrentUserConfigFunction()
  minBingSensitiveFunction()
  // 用户好友
  minBingUsersFunction()
  // 用户邀请
  minBingInvitationsFunction()
  // 用户群聊
  minBingGroupChatsFunction()
  // 群成员
  minBingGoupChatMembersFunction()
  // 数据更新时间
  minBingSyncTimeFunction()
  minBingConversationsFunction()
  minBingMessagesFunction()
  // 挂载会话已读时间处理
  minBingConversationReadFunction()
  // 挂载队列任务列表处理
  minBingQueueTaskFunction()
  // 挂载好友分组处理
  minBingFriendGroupsFunction()
}

module.exports = { minBindDBFunction }
