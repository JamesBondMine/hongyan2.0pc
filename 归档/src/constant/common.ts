import imConfig from "../../imconfig.json"

export const DEFAULT_PAGINATION = {
  pageSize: 10,
}

export const DRAGGABLE_CLASSNAME = "draggable-dialog-title"

// 本地数据库版本号，不一致会重置，重置删除整个用户库
export const LOCAL_DB_VERSION = "1741751660613v"
// 全量更新标识，不一致会全量更新，全量更新不删除表结构，只重新从服务端全量拉取一次数据
export const FULL_RENEWAL = "1722390153938v"
// loginAndUserConfigDB 清除标识
export const LOCAL_LOGIN_USER_DB_VERSION = "eShghgOE"
// 用户配置 SystemConfigDB 版本号，不一致会删除当前表
export const LOCAL_SYSTEM_CONIFG_DB_VERSION = "1736229704147f"
// 用户队列任务 queueTaskDB 版本号，不一致会删除当前表
export const LOCAL_QUEUE_TASK_DB_VERSION = "1737431221140f"

// 移动端宽度阈值
export const PLATFORM_MOBILE_WIDTH = 620

// 本地配置项
export enum SystemConfigEnum {
  OSS_URL = "ossUrl",
  OSS_INFO_TIME = "ossInfoTime",
  FORWARD_INFO = "forwardInfo",
  FORWARD_INFO_TIME = "forwardInfoTime",
  HTTP_NETWORK_NODE = "HTTPNetworkNode", // 存储竞速成功后的节点信息
  HTTP_DNS_TIME = "httpDnsTime",
  OPTIMAL_NODE = "optimalNode",
  OPTIMAL_NODE_VISITED = "optimalNodeVisited",
  OPTIMAL_NODE_LIST = "optimalNodeList",
  BUCKET = "bucket",
  DEVICE_CONFIG = "deviceConfig",
  DEVICE_UUID = "deviceUuid",
  APP_VERSION = "appVersion", // 应用版本号
  NAV_VERSION = "navVersion", // 导航版本配置
  ENV_TYPE = "envType", // 当前环境类型
}

// 转发节点缓存最大时间 24 小时，毫秒数
export const FORWARD_INFO_TIME_MAX = 24 * 60 * 60 * 1000

// http 请求超时时间 60 秒，毫秒数
export const HTTP_TIME_OUT = 60000

// 获取好友默认分页数
export const FETCH_FRIEND_PAGE_SIZE = 200

// 日志上报地址
export const LOGAN_WEB_URL = imConfig.publishUrlOriginal

// 隐私协议地址
export const POLICY_URL = imConfig.policyUrl

// 阿里云 HTTP DNS 解析
export const ALIYUN_DNS_API_URL = "https://223.5.5.5/resolve"

// 获取公网 ip
export const PUBLIC_NETWORK_URL = [
  "https://api.ipify.org",
  "https://ipinfo.io/ip",
  "https://ifconfig.me/ip",
  "https://checkip.amazonaws.com",
  "http://checkip.amazonaws.com",
]
