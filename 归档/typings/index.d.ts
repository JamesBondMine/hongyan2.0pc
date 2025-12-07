/// <reference types="vite/client" />

type TNotifierProps = { title: string; content: string }

type TCreateChildWindowsProps = {
  uniqueId: string
  msgId: string
  url: string
  width?: string | number
  height?: string | number
  userAgent?: string
  modalTitle: string
  title: string
  messageList: any
  deepLength: number
  config: any
}

type TCreateChildWindowProps = {
  url: string
  width?: string | number
  height?: string | number
  userAgent?: string
}

declare type ElectronContextBridge = {
  moveWindow: (data: { movementY: number; movementX: number }) => void
  resizeMaxWindow: () => void
  resizeMinWindow: () => void
  minimize: () => void
  toggleMaximize: () => void
  notifier: ({ title, content }: TNotifierProps) => void
  openLocalFile: ({
    localPath,
    localPathWithoutFileName,
  }: {
    localPath: string
    localPathWithoutFileName: string
  }) => void
  openUrl: ({ url }: { url: string }) => void
  showUnread: (data: { unread: number; isFlashFrame: boolean }) => void
  hideHotkey: ({ action, shortcut, preValue }: { action: string; shortcut: string; preValue: string }) => void
  createChildWindow: ({ url, width, height, userAgent }: TCreateChildWindowProps) => void
  openTranslationAccountModals: () => void
  writeFile: ({
    folderPath,
    filePath,
    fileContent,
  }: {
    folderPath: string
    filePath: string
    fileContent: string
  }) => void
  readFileById: ({ corporateNumber, userId }: { corporateNumber: string; userId: string }) => void
  fileContent: (val) => void
  createChildWindows: ({
    uniqueId,
    msgId,
    url,
    width,
    height,
    userAgent,
    modalTitle,
    title,
    messageList,
    deepLength,
    config,
  }: TCreateChildWindowsProps) => void
  getMac: ({ mac }: { mac: string }) => void
  sendmac: (val) => void
  getPlatform: () => void
  sendPlatform: (systemPlatform) => void
  closeApp: () => void
  startDownload: ({ storeUrl, versionNumber }) => void
  CPUPlatform: (cpu) => void
  downloadEnd: (done) => void
  opentoolkey: () => void
  copyImageToClipboard?: (filePath: string) => Promise<{ success: boolean; message: string }>
  copyImageToClipboardAsync?: (filePath: string) => Promise<{ success: boolean; message: string }>
  // DNS解析相关方法
  resolveDomain: (domain: string) => Promise<{
    success: boolean
    ip?: string
    error?: string
  }>
  resolveDomains: (domains: string[]) => Promise<{
    success: boolean
    results: Array<{
      domain: string
      ip: string
      success: boolean
      error?: string
    }>
  }>
  testCrash?: (testType: string) => void
  sendRendererError?: (errorInfo: any) => void
  onCrashTestStarted?: (callback: (data: any) => void) => void
  onMainProcessError?: (callback: (errorInfo: any) => void) => void
}

declare type ElectronContextBridgeChild = {
  minimize: ({ uniqueId, msgId, deepLength }: { uniqueId: string; msgId: string; deepLength: number }) => void
  toggleMaximize: ({ uniqueId, msgId, deepLength }: { uniqueId: string; msgId: string; deepLength: number }) => void
  createChildWindows: ({
    uniqueId,
    msgId,
    url,
    width,
    height,
    userAgent,
    modalTitle,
    title,
    messageList,
    deepLength,
    config,
  }: TCreateChildWindowsProps) => void
}

interface TranslateConfigAPI {
  getTranslateConfig: (dialogId: string) => Promise<any>
  setTranslateConfig: (data: any) => Promise<any>
}

type LoginAndUserConfig = {
  loginNetwork: string
  loginAccount: string
  loginType: number
  deleteTableUnique?: string
  password?: string
}

type CurrentUserConfig = {
  userId: string
  winShowHideHotkey?: string
  systemNotification?: boolean
}

interface LoginAndUserConfigAPI {
  setLoginAndUserConfig: (data: any) => Promise<any>
  getLoginAndUserConfigLatest: () => Promise<LoginAndUserConfig>
  getLoginAndUserConfig: (loginNetwork: string) => Promise<LoginAndUserConfig>
  getLoginAndUserConfigAll: (data: { loginNetwork?: string; loginType?: number }) => Promise<LoginAndUserConfig[]>
  setCurrentUserConfig: (data: CurrentUserConfig) => Promise<any>
  getCurrentUserConfig: (userId: string) => Promise<CurrentUserConfig>
  deleteLoginAndUserConfig: (data: any) => Promise<any>
  dropLoginAndUserConfig: () => Promise<any>
}

interface SystemConfigAPI {
  getOneSystemConfig: (where: any) => Promise<string>
  upsertOneSystemConfig: (data: any) => Promise<any>
  dropSystemConfig: () => Promise<any>
  getProxyConfig: () => Promise<any>
  saveProxyConfig: (data: any) => Promise<any>
  testProxy: (data: any) => Promise<any>
  enableSystemProxy: () => Promise<any>
  disableSystemProxy: () => Promise<any>
  downloadURL: (data: { url: string; filename?: string; dataBase64?: string }) => Promise<any>
  copyCacheFile: (data: { url: string; suggestedName?: string; data?: ArrayBuffer }) => Promise<any>
}

type SensitiveItem = {
  wordText: string
  status: number
  updatedAt?: string
}

interface SensitiveApi {
  getSensitiveAll: () => Promise<SensitiveItem[]>
  getSensitiveLatestUpdateTime: () => Promise<string>
  addSensitiveMany: (data: SensitiveItem[]) => Promise<any>
  deleteSensitiveMany: (data: number[]) => Promise<any>
  updateSensitiveMany: (data: SensitiveItem[]) => Promise<any>
}

interface ConversationAPI {
  getConversationsAll: () => Promise<any>
  getConversationsCount: () => Promise<number>
  getConversationsByType: (data?: { searchType?: string[]; size?: number }) => Promise<any>
  getConversations: (data?: {
    searchType?: string[]
    size?: number
    time?: number
    isTop?: boolean
    isAllUnread?: boolean
    ids?: string[] | string
  }) => Promise<any>
  getConversationsLatestUpdateTime: () => Promise<any>
  getConversationsById: (id: string) => Promise<any>
  deleteConversationsMany: (data: string[]) => Promise<any>
  updateConversationsMany: (data: any[]) => Promise<any>
  addConversationsMany: (data: any[]) => Promise<any>
  upsertOneConversation: (data: any) => Promise<any>
}

interface ConversationReadAPI {
  getConversationReadByPaging: (data: any) => Promise<any>
  upsertOneConversationRead: (data: any) => void
}

interface MessageAPI {
  getMessagesByConversationId: (pragmas: {
    conversationId: string
    pageSize: number
    pageNumber: number
  }) => Promise<any[]>
  deleteMessagesByConversationIdAndFromUserId: (pragmas: {
    conversationId: string
    fromUserId: string[]
  }) => Promise<any>
  getLastMessageByConversationId: (conversationId: string) => Promise<any>
  getMessageById: (messageId: string) => Promise<any>
  deleteMessagesMany: (data: string[]) => Promise<any>
  deleteMessagesByConversationId: (params: { conversationId: string; timestamp?: number }) => Promise<any>
  deleteMessagesByFromUserId: (data: { conversationId: string; fromUserId: string }) => Promise<any>
  updateMessagesMany: (data: any[]) => Promise<any>
  addMessagesMany: (data: any[]) => Promise<any>
  addOneMessage: (data: any) => Promise<any>
  getMessagesByKeyword: (searchVal: string) => Promise<any>
  queryMessagesByKeywordWithPage: (searchParams: any) => Promise<any>
}

interface UsersAPI {
  getOneUser: (where: any, order: any) => Promise<any>
  getAllUsers: (where: any, limit: any, order: any, includeIn?: Record<string, any>) => Promise<any[]>
  upsertOneUser: (data: any) => Promise<any>
  addManyUsers: (data: any[]) => Promise<any>
  updateManyUsers: (data: any[]) => Promise<any>
  updateManyUserFields: (data: any, where: any) => Promise<any>
  deleteManyUsers: (where: any) => Promise<any>
  getUsersList: (queryParams: {
    where?: Record<string, any>
    order?: any[]
    excludeNotIn?: Record<string, any[]>
    includeIn?: Record<string, any[]>
    attributes?: any[]
    pageNo: number
    pageSize: number
  }) => Promise<any>
  getAllUserAndOnlineCount: (params: {
    where?: Record<string, any>
    excludeNotIn?: Record<string, any[]>
  }) => Promise<{ totalCount: number; onlineCount: number; ugUuid: string | null }[] | undefined>
  getQueryAllUsers: (queryParams?: {
    where?: Record<string, any>
    order?: any[]
    attributes?: any[]
    limit?: number
    excludeNotIn?: any[]
  }) => Promise<any[]>
}

interface GroupChatsAPI {
  getOneGroupChat: (where: any, order: any) => Promise<any>
  getAllGroupChats: (where: any, limit: any, order: any) => Promise<any[]>
  upsertOneGroupChat: (data: any) => Promise<any>
  addManyGroupChats: (data: any[]) => Promise<any>
  updateManyGroupChats: (data: any[], updateFields?: string[]) => Promise<any>
  updateManyGroupChatFields: (data: any, where: any) => Promise<any>
  deleteManyGroupChats: (where: any) => Promise<any>
  getQueryGroupChats: (queryParams: {
    where?: Record<string, any>
    order?: any[]
    excludeNotIn?: Record<string, any[]>
    attributes?: any[]
    pageNo: number
    pageSize: number
  }) => Promise<any>
}

interface GroupChatMembersAPI {
  getOneGroupChatMember: (where: any, order: any) => Promise<any>
  getAllGroupChatMembers: (where: any, limit: any, order: any) => Promise<any[]>
  upsertOneGroupChatMember: (data: any) => Promise<any>
  addManyGroupChatMembers: (data: any[]) => Promise<any>
  updateManyGroupChatMembers: (data: any[], updateFields?: string[]) => Promise<any>
  updateManyGroupChatMemberFields: (data: any, where: any) => Promise<any>
  deleteManyGroupChatMembers: (where: any) => Promise<any>
  countGroupChatMembers: (where: any) => Promise<any>
}

interface SyncTimeAPI {
  getOneSyncTime: (where: any) => Promise<string>
  upsertOneSyncTime: (data: any) => Promise<any>
  deleteManySyncTimes: (where: any) => Promise<any>
  resetSyncTime: () => Promise<any>
}

interface InvitationsAPI {
  getOneInvitation: (where: any, order: any) => Promise<any>
  getAllInvitations: (where: any, limit: any, order: any) => Promise<any[]>
  upsertOneInvitation: (data: any) => Promise<any>
  addManyInvitations: (data: any[]) => Promise<any>
  updateManyInvitations: (data: any[]) => Promise<any>
  updateManyInvitationFields: (data: any, where: any) => Promise<any>
  deleteManyInvitations: (where: any) => Promise<any>
  countInvitations: (where: any) => Promise<number>
}

interface GlobalCommonAPI {
  clearLocalDBCache: () => Promise<any>
  closeLocalDBConnection: () => Promise<any>
  clearLoginAndUserDBCache: () => Promise<any>
}

interface QueueTaskAPI {
  getAllQueueTask: (data: any) => Promise<any>
  upsertOneQueueTask: (data: any) => Promise<any>
  deleteManyQueueTask: (data: any) => void
  resetQueueTask: () => void
}

interface FriendGroupsAPI {
  getOneFriendGroup: (where: any, order: any) => Promise<any>
  getAllFriendGroups: (where: any, limit: any, order: any) => Promise<any[]>
  upsertOneFriendGroup: (data: any) => Promise<any>
  addManyFriendGroups: (data: any[]) => Promise<any>
  updateManyFriendGroups: (data: any[]) => Promise<any>
  updateManyFriendGroupFields: (data: any, where: any) => Promise<any>
  deleteManyFriendGroups: (where: any) => Promise<any>
  deleteAllFriendGroups: () => Promise<any>
  getFriendGroupLatestUpdateTime: (where: any) => Promise<string>
  countFriendGroups: (where: any) => Promise<number>
}

type SQLiteDBAPI = TranslateConfigAPI &
  LoginAndUserConfigAPI &
  SystemConfigAPI &
  SensitiveApi &
  ConversationAPI &
  MessageAPI &
  UsersAPI &
  GroupChatsAPI &
  GroupChatMembersAPI &
  SyncTimeAPI &
  InvitationsAPI &
  GlobalCommonAPI &
  ConversationReadAPI &
  QueueTaskAPI &
  FriendGroupsAPI

// 数据库相关操作
interface ElectronContextDBTEXT extends SQLiteDBAPI {
  openCurrentUserDB: (name: string) => Promise<any>
  openLoginAndUserConfigDB: () => Promise<any>
}

// 系统配置有关
interface SystemConfigBridge {
  getSystemLanguag: () => Promise<any>
  getLocalConfig: () => Promise<{
    openDevTools?: boolean
    isMessageFailure?: boolean
    isIgnoreAckMessage?: boolean
    isIgnoreClearUnRead?: boolean
    isIgnoreBatchQueueTask?: boolean
    timeoutInterval?: number
  }>
}

enum FileCacheType {
  // 头像缓存
  AVATAR,
  // 图片缓存
  IMAGE,
  // 表情包表情
  sticker,
  // 视频缓存
  MEDIA,
  // 文件缓存
  FILE,
}

interface FileCacheParams {
  userId: string
  url: string
  cacheType: FileCacheType
  groupId?: string
  data?: ArrayBufferLike
}

interface FileCacheBridge {
  saveFile: (params: FileCacheParams) => void
  readFile: (params: FileCacheParams) => string | Promise<string>
  saveFileFromNetwork: (params: FileCacheParams) => void
  cleanupAllCacheFile: () => void
}

type SaveUploadFileParamsType = {
  fileName: string
  fileBuffer: ArrayBuffer
  userId: string
}

type ReUploadFileParamsType = {
  stsConfig?: Record<string, string>
  ossConfigType: string
  bucketName: string
  endPoint: string
  regionId: string
  customDomainGet?: string
  customDomainPut?: string
  baseURL?: string
  publicKeyStr?: string
  tenantCode?: string
  addHeaders?: Record<string, any>
  localPath: string
  thumbnailPath?: string
  userId: string
}

type ReUploadFileResType = {
  original: string
  thumbnail: string
}

type ReUploadBridgeType = {
  clearUploadFileCache: () => void
  saveUploadFile: (params: SaveUploadFileParamsType) => Promise<string>
  reUploadFile: (params: ReUploadFileParamsType) => Promise<ReUploadFileResType | undefined>
}

type LogsBridgeType = {
  exportLogs: (options: any) => Promise<{ success: boolean; message: string }>
  logInfo: (...params: any[]) => void
  logError: (...params: any[]) => void
}

// 用户配置相关类型
type UserConfigResult<T = any> = {
  success: boolean
  data?: T
  error?: string
  message?: string
}

type UserConfigBridgeType = {
  readUserConfig: () => Promise<UserConfigResult>
  writeUserConfig: (config: Record<string, any>) => Promise<UserConfigResult>
  updateUserConfig: (updates: Record<string, any>) => Promise<UserConfigResult>
  deleteUserConfig: () => Promise<UserConfigResult>
  getUserConfigPath: () => Promise<UserConfigResult<{ path: string }>>
}

interface Window {
  __ELECTRON_CONTEXT_BRIDGE__?: ElectronContextBridge
  __ELECTRON_CONTEXT_DB_BRIDGE__?: ElectronContextDBTEXT
  __ELECTRON_CONTEXT_SYSTEM_CONFIG_BRIDGE__?: SystemConfigBridge
  __ELECTRON_CONTEXT_SYSTEM_FILE_CACHE?: FileCacheBridge
  __ELECTRON_CONTEXT_SYSTEM_REUPLOAD__?: ReUploadBridgeType
  __ELECTRON_CONTEXT_BRIDGE_CHILD__?: ElectronContextBridgeChild
  __ELECTRON_CONTEXT_SYSTEM_LOGS__?: LogsBridgeType
  __ELECTRON_CONTEXT_USER_CONFIG__?: UserConfigBridgeType
  globalNavigate: import("react-router").NavigateFunction
}

/**
 * 将 T 中的 K 字段设置为可选字段（可以为 undefined）
 */
declare type Optional<T, K extends keyof T> = Pick<Partial<T>, K> & Omit<T, K>

/**
 * 将 T 中的 K 字段设置为必选字段
 */
declare type RequireField<T, K extends keyof T> = T & Required<Pick<T, K>>

declare type ValueOf<T> = T[keyof T]

declare module "crypto-js"
declare module "store"
declare module "image-conversion"
declare module "esdk-obs-browserjs"
