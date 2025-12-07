import { customEvents, getAPIBaseURL } from "~/utils"
import { logInfo } from "~/utils/logger"

import { AuthClient } from "./auth-sdk"
import { BizClient } from "./biz-sdk"
import { HealthClient } from "./health-sdk"
import { OssClient } from "./oss-sdk"
import { PhoneClient } from "./phone-sdk"
import { UserClient } from "./user-sdk"

export let authClient = new AuthClient(getAPIBaseURL("/auth"))
export let bizClient = new BizClient(getAPIBaseURL("/biz"))
export let phoneClient = new PhoneClient(getAPIBaseURL("/phone"))
export let publicKeyClient = new BizClient(getAPIBaseURL("/oss"))
export let ossClient = new OssClient(getAPIBaseURL())
export let userClient = new UserClient(getAPIBaseURL("/zim-user"))
export let healthClient = new HealthClient(getAPIBaseURL())

// 定义一个函数用于初始化 SDK 客户端
const initializeSDK = () => {
  authClient = new AuthClient(getAPIBaseURL("/auth"))
  bizClient = new BizClient(getAPIBaseURL("/biz"))
  phoneClient = new PhoneClient(getAPIBaseURL("/phone"))
  publicKeyClient = new BizClient(getAPIBaseURL("/oss"))
  ossClient = new OssClient(getAPIBaseURL())
  userClient = new UserClient(getAPIBaseURL("/zim-user"))
  healthClient = new HealthClient(getAPIBaseURL())
  logInfo("[getAPIBaseURL]", getAPIBaseURL("/auth"))
}

// 监听派发过来的 updateHttp 事件
window.addEventListener(customEvents.UPDATE_HTTP, () => {
  initializeSDK()
})
