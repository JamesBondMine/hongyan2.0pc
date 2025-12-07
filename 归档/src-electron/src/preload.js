const { contextBridge, ipcRenderer } = require("electron")

contextBridge.exposeInMainWorld("__ELECTRON_CONTEXT_BRIDGE__", {
  moveWindow: (position) => {
    ipcRenderer.send("moveWindow", position)
  },
  resizeMaxWindow: () => {
    return ipcRenderer.invoke("resizeMaxWindow")
  },
  resizeMinWindow: () => {
    return ipcRenderer.invoke("resizeMinWindow")
  },
  minimize: () => {
    ipcRenderer.send("minimize")
  },
  toggleMaximize: () => {
    ipcRenderer.send("toggleMaxmimize")
  },
  writeFile: (filePath, fileContent) => {
    ipcRenderer.send("writeFile", filePath, fileContent)
  },
  readFileById: (userId) => {
    ipcRenderer.send("readFileById", userId)
  },
  getMac: (mac) => {
    ipcRenderer.send("getMac", mac)
  },
  fileContent: (data) => {
    ipcRenderer.once("fileContent", data)
  },
  sendmac: (data) => {
    ipcRenderer.once("sendmac", data)
  },
  openLocalFile: (args) => {
    ipcRenderer.send("openLocalFile", args)
  },
  notifier: ({ title, content }) => {
    ipcRenderer.send("notifier", { title, content })
  },
  openUrl: ({ url }) => {
    ipcRenderer.send("openUrl", { url })
  },
  showUnread: (data) => {
    ipcRenderer.send("showUnread", data)
  },
  hideHotkey: ({ shortcut, action, preValue }) => {
    ipcRenderer.send("hideHotkey", { shortcut, action, preValue })
  },
  createChildWindow: ({ url, width, height }) => {
    ipcRenderer.send("createChildWindow", { url, width, height })
  },
  createChildWindows: (params) => {
    ipcRenderer.send("createChildWindows", params)
  },
  getPlatform: () => {
    ipcRenderer.send("getPlatform")
  },
  sendPlatform: (systemPlatform) => {
    ipcRenderer.once("sendPlatform", systemPlatform)
  },
  closeApp: () => {
    ipcRenderer.send("closeApp")
  },
  startDownload: (params) => {
    ipcRenderer.send("startDownload", params)
  },
  CPUPlatform: (cpu) => {
    ipcRenderer.once("CPUPlatform", cpu)
  },
  downloadEnd: (done) => {
    ipcRenderer.once("downloadEnd", done)
  },
  opentoolkey: () => {
    ipcRenderer.send("opentoolkey")
  },
  // DNS解析相关方法
  resolveDomain: (domain) => {
    return ipcRenderer.invoke("resolveDomain", domain)
  },
  resolveDomains: (domains) => {
    return ipcRenderer.invoke("resolveDomains", domains)
  },
  // 图片复制到剪贴板（同步版本，保持兼容性）
  copyImageToClipboard: (filePath) => {
    return ipcRenderer.invoke("copyImageToClipboard", filePath)
  },
  // 图片复制到剪贴板（异步优化版本）
  copyImageToClipboardAsync: (filePath) => {
    return ipcRenderer.invoke("copyImageToClipboardAsync", filePath)
  },
  // ==================== 崩溃测试相关 ====================
  // 发送测试崩溃请求
  testCrash: (testType) => {
    ipcRenderer.send("test-crash", testType)
  },
  // 监听崩溃测试开始
  onCrashTestStarted: (callback) => {
    ipcRenderer.on("crash-test-started", (event, data) => callback(data))
  },
  // 发送渲染进程错误信息到主进程
  sendRendererError: (errorInfo) => {
    ipcRenderer.send("renderer-error", errorInfo)
  },
  // 监听主进程错误（用于 Sentry 上报）
  onMainProcessError: (callback) => {
    ipcRenderer.on("main-process-error", (event, errorInfo) => callback(errorInfo))
  },
  // ==================== 崩溃测试结束 ====================
})

// ipcRenderer.on("networkStatusResponse", (event, data) => {
//   // 接收到数据后在适当的地方触发 window.dispatchEvent
//   if (!document.getElementById("onlineType")) return

//   document.getElementById("onlineType").innerText = data
// })

// 系统配置 有关的api
contextBridge.exposeInMainWorld("__ELECTRON_CONTEXT_SYSTEM_CONFIG_BRIDGE__", {
  getSystemLanguag: async () => {
    return ipcRenderer.invoke("getSystemLanguag")
  },
  getLocalConfig: () => {
    return ipcRenderer.invoke("getLocalConfig")
  },
})

// cache file 读写
contextBridge.exposeInMainWorld("__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE", {
  saveFile: ({ userId, url, groupId, cacheType, data }) => {
    return ipcRenderer.send("saveFile", { userId, url, groupId, cacheType, data })
  },
  readFile: ({ userId, url, groupId, cacheType }) => {
    // console.log("进入__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE，读取本地数据", userId, url)
    return ipcRenderer.invoke("readFile", { userId, url, groupId, cacheType })
  },
  saveFileFromNetwork: ({ userId, url, groupId, cacheType, data }) => {
    return ipcRenderer.send("saveFileFromNetwork", { userId, url, groupId, cacheType })
  },
  cleanupAllCacheFile: () => {
    return ipcRenderer.send("cleanupAllCacheFile")
  },
})

// 消息重发上传
contextBridge.exposeInMainWorld("__ELECTRON_CONTEXT_SYSTEM_REUPLOAD__", {
  clearUploadFileCache: () => {
    return ipcRenderer.send("clearUploadFileCache")
  },
  saveUploadFile: (params) => {
    return ipcRenderer.invoke("saveUploadFile", params)
  },
  reUploadFile: (params) => {
    return ipcRenderer.invoke("reUploadFile", params)
  },
})

// 安全暴露日志方法和导出功能
contextBridge.exposeInMainWorld("__ELECTRON_CONTEXT_SYSTEM_LOGS__", {
  exportLogs: (options) => ipcRenderer.invoke("exportLogs", options),
  logInfo: (params) => ipcRenderer.send("logInfo", params),
  logError: (params) => ipcRenderer.send("logError", params),
})

// 用户配置 API
contextBridge.exposeInMainWorld("__ELECTRON_CONTEXT_USER_CONFIG__", {
  readUserConfig: () => ipcRenderer.invoke("readUserConfig"),
  writeUserConfig: (config) => ipcRenderer.invoke("writeUserConfig", config),
  updateUserConfig: (updates) => ipcRenderer.invoke("updateUserConfig", updates),
  deleteUserConfig: () => ipcRenderer.invoke("deleteUserConfig"),
  getUserConfigPath: () => ipcRenderer.invoke("getUserConfigPath"),
})

const TRANSLATE_CONFIG_DB_API = {
  getTranslateConfig: async (dialogId) => {
    return ipcRenderer.invoke("getTranslateConfig", { dialogId })
  },
  setTranslateConfig: (data) => {
    return ipcRenderer.invoke("setTranslateConfig", { data })
  },
}

const LOGIN_USER_CONFIG_DB_API = {
  getLoginAndUserConfig: async (loginNetwork) => {
    return ipcRenderer.invoke("getLoginAndUserConfig", { loginNetwork })
  },
  setLoginAndUserConfig: (data) => {
    return ipcRenderer.invoke("setLoginAndUserConfig", { data })
  },
  getLoginAndUserConfigAll: async (loginNetwork) => {
    return ipcRenderer.invoke("getLoginAndUserConfigAll", { loginNetwork })
  },
  deleteLoginAndUserConfig: async (where) => {
    return ipcRenderer.invoke("deleteLoginAndUserConfig", { where })
  },
  getLoginAndUserConfigLatest: () => {
    return ipcRenderer.invoke("getLoginAndUserConfigLatest")
  },
  dropLoginAndUserConfig: () => {
    return ipcRenderer.invoke("dropLoginAndUserConfig")
  },
  setCurrentUserConfig: (data) => {
    return ipcRenderer.invoke("setCurrentUserConfig", { data })
  },
  getCurrentUserConfig: (userId) => {
    return ipcRenderer.invoke("getCurrentUserConfig", { userId })
  },
}

// 通用配置 API
const SYSTEM_CONFIG_DB_API = {
  getOneSystemConfig: async (where) => {
    return ipcRenderer.invoke("getOneSystemConfig", { where })
  },
  upsertOneSystemConfig: (data) => {
    return ipcRenderer.invoke("upsertOneSystemConfig", { data })
  },
  dropSystemConfig: () => {
    return ipcRenderer.invoke("dropSystemConfig")
  },
  getProxyConfig: async () => {
    return ipcRenderer.invoke("getProxyConfig")
  },
  saveProxyConfig: async (data) => {
    return ipcRenderer.invoke("saveProxyConfig", data)
  },
  enableSystemProxy: async () => {
    return ipcRenderer.invoke("enableSystemProxy")
  },
  disableSystemProxy: async () => {
    return ipcRenderer.invoke("disableSystemProxy")
  },
  testProxy: async (data) => {
    return ipcRenderer.invoke("testProxy", data)
  },
  downloadURL: async ({ url, filename, dataBase64 }) => {
    return ipcRenderer.invoke("downloadURL", { url, filename, dataBase64 })
  },
  copyCacheFile: async ({ url, suggestedName, data }) => {
    return ipcRenderer.invoke("copyCacheFile", { url, suggestedName, data })
  },
}

// 敏感词API
const SENSITIVE_DB_API = {
  getSensitiveAll: async () => {
    return ipcRenderer.invoke("getSensitiveAll")
  },
  getSensitiveLatestUpdateTime: async () => {
    return ipcRenderer.invoke("getSensitiveLatestUpdateTime")
  },
  addSensitiveMany: (data) => {
    return ipcRenderer.invoke("addSensitiveMany", { data })
  },
  deleteSensitiveMany: (data) => {
    return ipcRenderer.invoke("deleteSensitiveMany", { data })
  },
  updateSensitiveMany: (data) => {
    return ipcRenderer.invoke("updateSensitiveMany", { data })
  },
}

// 用户好友 API
const USER_FRIENDS_DB_API = {
  getOneUser: async (where, order) => {
    return ipcRenderer.invoke("getOneUser", { where, order })
  },
  getAllUsers: async (where, limit, order, includeIn) => {
    return ipcRenderer.invoke("getAllUsers", { where, limit, order, includeIn })
  },
  getQueryAllUsers: async (queryParams) => {
    return ipcRenderer.invoke("getQueryAllUsers", queryParams)
  },
  getUsersList: async (queryParams) => {
    return ipcRenderer.invoke("getUsersList", queryParams)
  },
  getAllUserAndOnlineCount: async (params) => {
    return ipcRenderer.invoke("getAllUserAndOnlineCount", params)
  },
  upsertOneUser: (data) => {
    return ipcRenderer.invoke("upsertOneUser", { data })
  },
  addManyUsers: (data) => {
    return ipcRenderer.invoke("addManyUsers", { data })
  },
  updateManyUsers: (data) => {
    return ipcRenderer.invoke("updateManyUsers", { data })
  },
  updateManyUserFields: (data, where) => {
    return ipcRenderer.invoke("updateManyUserFields", { data, where })
  },
  deleteManyUsers: (where) => {
    return ipcRenderer.invoke("deleteManyUsers", { where })
  },
}

// 用户邀请 API
const INVITATIONS_DB_API = {
  getOneInvitation: (where, order) => {
    return ipcRenderer.invoke("getOneInvitation", { where, order })
  },
  getAllInvitations: (where, limit, order) => {
    return ipcRenderer.invoke("getAllInvitations", { where, limit, order })
  },
  upsertOneInvitation: (data) => {
    return ipcRenderer.invoke("upsertOneInvitation", { data })
  },
  addManyInvitations: (data) => {
    return ipcRenderer.invoke("addManyInvitations", { data })
  },
  updateManyInvitations: (data) => {
    return ipcRenderer.invoke("updateManyInvitations", { data })
  },
  updateManyInvitationFields: (data, where) => {
    return ipcRenderer.invoke("updateManyInvitationFields", { data, where })
  },
  deleteManyInvitations: (where) => {
    return ipcRenderer.invoke("deleteManyInvitations", { where })
  },
  countInvitations: (where) => {
    return ipcRenderer.invoke("countInvitations", { where })
  },
}

// 用户群聊 API
const GROUP_CHATS_DB_API = {
  getOneGroupChat: async (where, order) => {
    return ipcRenderer.invoke("getOneGroupChat", { where, order })
  },
  getAllGroupChats: async (where, limit, order) => {
    return ipcRenderer.invoke("getAllGroupChats", { where, limit, order })
  },
  upsertOneGroupChat: (data) => {
    return ipcRenderer.invoke("upsertOneGroupChat", { data })
  },
  addManyGroupChats: (data) => {
    return ipcRenderer.invoke("addManyGroupChats", { data })
  },
  updateManyGroupChats: (data, updateFields) => {
    return ipcRenderer.invoke("updateManyGroupChats", { data, updateFields })
  },
  updateManyGroupChatFields: (data, where) => {
    return ipcRenderer.invoke("updateManyGroupChatFields", { data, where })
  },
  deleteManyGroupChats: (where) => {
    return ipcRenderer.invoke("deleteManyGroupChats", { where })
  },
  getQueryGroupChats: (queryParams) => {
    return ipcRenderer.invoke("getQueryGroupChats", queryParams)
  },
}

// 群成员 API
const GROUP_CHAT_MEMBERS_DB_API = {
  getOneGroupChatMember: async (where, order) => {
    return ipcRenderer.invoke("getOneGroupChatMember", { where, order })
  },
  getAllGroupChatMembers: async (where, limit, order) => {
    return ipcRenderer.invoke("getAllGroupChatMembers", { where, limit, order })
  },
  upsertOneGroupChatMember: (data) => {
    return ipcRenderer.invoke("upsertOneGroupChatMember", { data })
  },
  addManyGroupChatMembers: (data) => {
    return ipcRenderer.invoke("addManyGroupChatMembers", { data })
  },
  updateManyGroupChatMembers: (data, updateFields) => {
    return ipcRenderer.invoke("updateManyGroupChatMembers", { data, updateFields })
  },
  updateManyGroupChatMemberFields: (data, where) => {
    return ipcRenderer.invoke("updateManyGroupChatMemberFields", { data, where })
  },
  deleteManyGroupChatMembers: (where) => {
    return ipcRenderer.invoke("deleteManyGroupChatMembers", { where })
  },
  countGroupChatMembers: (where) => {
    return ipcRenderer.invoke("countGroupChatMembers", { where })
  },
}

// 数据更新时间 API
const SYNC_TIME_DB_API = {
  getOneSyncTime: async (where) => {
    return ipcRenderer.invoke("getOneSyncTime", { where })
  },
  upsertOneSyncTime: (data) => {
    return ipcRenderer.invoke("upsertOneSyncTime", { data })
  },
  deleteManySyncTimes: (where) => {
    return ipcRenderer.invoke("deleteManySyncTimes", { where })
  },
  resetSyncTime: () => {
    return ipcRenderer.invoke("resetSyncTime")
  },
}

// 会话列表
const CONVERSATIONS_DB_API = {
  getConversationsAll: async () => {
    return ipcRenderer.invoke("getConversationsAll")
  },
  getConversationsCount: async () => {
    return ipcRenderer.invoke("getConversationsCount")
  },
  getConversations: async (data) => {
    return ipcRenderer.invoke("getConversations", { data })
  },
  getConversationsByType: async (data) => {
    return ipcRenderer.invoke("getConversationsByType", { data })
  },
  getConversationsLatestUpdateTime: async () => {
    return ipcRenderer.invoke("getConversationsLatestUpdateTime")
  },
  upsertOneConversation: (data) => {
    return ipcRenderer.invoke("upsertOneConversation", { data })
  },
  addConversationsMany: (data) => {
    return ipcRenderer.invoke("addConversationsMany", { data })
  },
  deleteConversationsMany: (data) => {
    return ipcRenderer.invoke("deleteConversationsMany", { data })
  },
  updateConversationsMany: (data) => {
    return ipcRenderer.invoke("updateConversationsMany", { data })
  },
  getConversationsById: (id) => {
    return ipcRenderer.invoke("getConversationsById", { id })
  },
}

// 会话已读
const CONVERSATION_READ_DB_API = {
  getConversationReadByPaging: async (data) => {
    return ipcRenderer.invoke("getConversationReadByPaging", { data })
  },
  upsertOneConversationRead: async (data) => {
    return ipcRenderer.invoke("upsertOneConversationRead", { data })
  },
}

// 消息
const MESSAGES_DB_API = {
  getMessagesByConversationId: async (data) => {
    return ipcRenderer.invoke("getMessagesByConversationId", { data })
  },
  deleteMessagesByConversationIdAndFromUserId: async (data) => {
    return ipcRenderer.invoke("deleteMessagesByConversationIdAndFromUserId", { data })
  },
  getLastMessageByConversationId: async (data) => {
    return ipcRenderer.invoke("getLastMessageByConversationId", { data })
  },
  getMessageById: (id) => {
    return ipcRenderer.invoke("getMessageById", { id })
  },
  addMessagesMany: (data) => {
    return ipcRenderer.invoke("addMessagesMany", { data })
  },
  addOneMessage: (data) => {
    return ipcRenderer.invoke("addOneMessage", { data })
  },
  updateMessagesMany: (data) => {
    return ipcRenderer.invoke("updateMessagesMany", { data })
  },
  deleteMessagesMany: (data) => {
    return ipcRenderer.invoke("deleteMessagesMany", { data })
  },
  deleteMessagesByConversationId: (data) => {
    return ipcRenderer.invoke("deleteMessagesByConversationId", { data })
  },
  deleteMessagesByFromUserId: (data) => {
    return ipcRenderer.invoke("deleteMessagesByFromUserId", { data })
  },
  getMessagesByKeyword: (data) => {
    return ipcRenderer.invoke("getMessagesByKeyword", { data })
  },
  queryMessagesByKeywordWithPage: (data) => {
    return ipcRenderer.invoke("queryMessagesByKeywordWithPage", { data })
  },
}

// 队列任务列表
const QUEUE_TASK_DB_API = {
  getAllQueueTask: (data) => {
    return ipcRenderer.invoke("getAllQueueTask", { data })
  },
  upsertOneQueueTask: (data) => {
    return ipcRenderer.invoke("upsertOneQueueTask", { data })
  },
  deleteManyQueueTask: (data) => {
    return ipcRenderer.invoke("deleteManyQueueTask", { data })
  },
  resetQueueTask: () => {
    return ipcRenderer.invoke("resetQueueTask")
  },
}

// 好友分组 API
const FRIEND_GROUPS_DB_API = {
  getOneFriendGroup: async (where, order) => {
    return ipcRenderer.invoke("getOneFriendGroup", { where, order })
  },
  getAllFriendGroups: async (where, limit, order) => {
    return ipcRenderer.invoke("getAllFriendGroups", { where, limit, order })
  },
  upsertOneFriendGroup: (data) => {
    return ipcRenderer.invoke("upsertOneFriendGroup", { data })
  },
  addManyFriendGroups: (data) => {
    return ipcRenderer.invoke("addManyFriendGroups", { data })
  },
  updateManyFriendGroups: (data) => {
    return ipcRenderer.invoke("updateManyFriendGroups", { data })
  },
  updateManyFriendGroupFields: (data, where) => {
    return ipcRenderer.invoke("updateManyFriendGroupFields", { data, where })
  },
  deleteManyFriendGroups: (where) => {
    return ipcRenderer.invoke("deleteManyFriendGroups", { where })
  },
  deleteAllFriendGroups: () => {
    return ipcRenderer.invoke("deleteAllFriendGroups")
  },
  getFriendGroupLatestUpdateTime: async (where) => {
    return ipcRenderer.invoke("getFriendGroupLatestUpdateTime", { where })
  },
  countFriendGroups: (where) => {
    return ipcRenderer.invoke("countFriendGroups", { where })
  },
}

// TODO： 尝试过将preload 切开，但时间有限没有成功，所以先以此种方式进行分割
// 数据库相关的，单独切出来一个API，
// 后面段业务逻辑 也需要以test为例单独切出来，方便寻找
contextBridge.exposeInMainWorld("__ELECTRON_CONTEXT_DB_BRIDGE__", {
  openCurrentUserDB: (name) => {
    ipcRenderer.send("openCurrentUserDB", { name })
  },
  openLoginAndUserConfigDB() {
    ipcRenderer.send("openLoginAndUserConfigDB")
  },
  // 清空本地数据
  clearLocalDBCache: () => {
    return ipcRenderer.invoke("clearLocalDBCache")
  },
  // 关闭数据库连接
  closeLocalDBConnection: () => {
    return ipcRenderer.invoke("closeLocalDBConnection")
  },
  // 清空登录用户数据
  clearLoginAndUserDBCache: () => {
    return ipcRenderer.invoke("clearLoginAndUserDBCache")
  },
  ...TRANSLATE_CONFIG_DB_API,
  ...LOGIN_USER_CONFIG_DB_API,
  ...SYSTEM_CONFIG_DB_API,
  ...SENSITIVE_DB_API,
  ...USER_FRIENDS_DB_API,
  ...INVITATIONS_DB_API,
  ...GROUP_CHATS_DB_API,
  ...GROUP_CHAT_MEMBERS_DB_API,
  ...SYNC_TIME_DB_API,
  ...CONVERSATIONS_DB_API,
  ...MESSAGES_DB_API,
  ...CONVERSATION_READ_DB_API,
  ...QUEUE_TASK_DB_API,
  ...FRIEND_GROUPS_DB_API,
})
