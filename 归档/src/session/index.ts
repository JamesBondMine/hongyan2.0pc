import Storage from "store"
import { v4 as uuidv4 } from "uuid"

import { LOGAN_WEB_URL, LS_KEY_TOKEN, LS_KEY_USER_INFO, OssStorage, SystemConfigEnum } from "~/constant"
import { resetState } from "~/StateManager"
import { closeLocalDBConnection, deletedDB, IEntity, inElectron, openDB } from "~/utils"
import { customDispatchEvent, customEvents } from "~/utils"
import weakPasswordManager from "~/utils/checkWeakPassword"
import { clearMessageReadData } from "~/utils/handleMessageRead"

import { clearCurrentUserInfo, setCurrentUserInfo } from "./currentUserInfo"
import { setToken } from "./setToken"
import { store } from "./store"

// 加载当前 Token 到 Session
export const sessionToken = Storage.get(LS_KEY_TOKEN)
sessionToken && setToken(sessionToken)

// 加载当前 UserInfo 到 Session
export const sessionUserInfo = Storage.get(LS_KEY_USER_INFO)
sessionUserInfo && setCurrentUserInfo(sessionUserInfo)

const CONNECTION_SESSION_ID = uuidv4()

/**
 * Session 管理
 */
export const session = {
  get token() {
    return store.token as string
  },
  get userId() {
    return store.userId as string
  },
  get username() {
    return store.username as string
  },
  get nickname() {
    return store.nickname as string
  },
  get avatar() {
    return store.avatar as string
  },
  get deviceType() {
    return inElectron ? "PC" : "WEB"
  },
  get platform() {
    return inElectron && Storage.get("CPU") && Storage.get("CPU").includes("Apple") ? "MAC" : "WINDOW"
  },
  get deviceUuid() {
    // // 原来 生成的，
    // const uuidv = localStorage.getItem(LS_KEY_UUID) || uuidv4()
    // localStorage.setItem(LS_KEY_UUID, uuidv)
    //
    // // 将mac地址进行加密处理，web端无法获取mac地址，所以使用uuid代替
    // const uuid = Storage.get("macid") || uuidv
    //
    // return md5(uuid)
    return Storage.get(SystemConfigEnum.DEVICE_UUID)
  },
  // 企业号
  get corporateNum() {
    return Storage.get(OssStorage.CORPORATE_NUMBER)
  },
  // 验签 加密 租户Code
  get tenantCode() {
    return Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data.tenantCode : undefined
  },
  // 是否加密data
  get isEncrypt() {
    return Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data.isEncrypt : undefined
  },
  // 是否显示钱包
  get isShowWallet() {
    const isOwnPackaged = Storage.get(SystemConfigEnum.ENV_TYPE) === "independent"
    // 全局控制 钱包显示
    const initAppData = Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data : null

    return isOwnPackaged && initAppData.walletEnable === "true"
  },
  // 客户端验证码版本
  get captchaVersion() {
    return Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data.captchaChannel : undefined
  },
  // HTTP DNS
  get httpDnsUrl() {
    return Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data.http_dns_domain : undefined
  },
  // log Url
  get loganUrl() {
    const httpNetwork = Storage.get(OssStorage.HTTP_NETWORK)

    if (!httpNetwork || !httpNetwork.data.sys_uploadlog_domain) return LOGAN_WEB_URL

    return httpNetwork.data.sys_uploadlog_domain + "/logan-web/logan/web/upload.json"
  },
  get publicIp() {
    return Storage.get("publicIp")
  },
  /**
   * TODO: 目前orgName是固定值，后面会根据具体需求填充
   *
   * orgName: 机构名称，用于支持多租户
   */
  get orgName() {
    return "1595975575091130369"
  },
  get connectionSessionId() {
    return CONNECTION_SESSION_ID
  },
  /**
   *  日志线路 ID
   *  TODO: 方便服务端查看日志
   */
  get lineId() {
    return uuidv4()
  },
  objectStore: <T extends IEntity>(userId: string, storeName: string) =>
    userId ? openDB(userId)?.store<T>(storeName) : null,
  refresh(token: string) {
    // 设置 token
    setToken(token)
    Storage.set(LS_KEY_TOKEN, token)
  },
  signIn(token: string, userInfo: any) {
    // 设置 token
    setToken(token)
    Storage.set(LS_KEY_TOKEN, token)
    // 设置用户信息
    setCurrentUserInfo(userInfo)
    Storage.set(LS_KEY_USER_INFO, userInfo)
  },
  signOut() {
    resetState()
    // 关闭 WebSocket 连接，防止重连
    customDispatchEvent(customEvents.CLOSE_WEBSOCKET)
    // 重置token
    setToken(undefined)
    Storage.remove(LS_KEY_TOKEN)
    // 重置用户信息
    clearCurrentUserInfo()
    Storage.remove(LS_KEY_USER_INFO)
    // 关闭数据库连接
    closeLocalDBConnection()
    // 清理消息已读缓存的数据
    clearMessageReadData()
    // 清除弱密码 缓存
    weakPasswordManager.clear()
  },
  deleteDB(userId: string) {
    userId ? deletedDB(userId) : null
  },
}

// @ts-ignore
window.session = session
