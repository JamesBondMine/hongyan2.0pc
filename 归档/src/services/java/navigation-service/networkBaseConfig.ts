// 环境类型枚举
export enum EnvType {
  TEST = "test",
  INDEPENDENT = "independent",
  PUBLIC = "public",
  AUTO = "auto",
}

export type NonAutoEnvType = Exclude<EnvType, EnvType.AUTO>

export const networkTypeOptions = [
  { value: EnvType.PUBLIC, label: "公共" },
  { value: EnvType.INDEPENDENT, label: "独立" },
  { value: EnvType.TEST, label: "测试" },
  { value: EnvType.AUTO, label: "自动" },
]

// 自动环境类型顺序
export const AUTO_NETWORK_TYPE_ORDER: NonAutoEnvType[] = [EnvType.PUBLIC, EnvType.INDEPENDENT, EnvType.TEST]

// 初始化默认环境
export const DEFAULT_NETWORK_TYPE: EnvType = EnvType.TEST

export enum navVersion {
  NAV2 = "nav2.0",
  NAV3 = "nav3.0",
}

export type FallbackEndpoints = {
  domestic: string[]
  overseas: string[]
}
export type NetworkEnvironment = NonAutoEnvType

export type NetworkBaseConfig = {
  // 应用环境
  env: NetworkEnvironment
  //  主 http dns
  mainBucketUrlTCPDNS: string
  // 备 http dns
  buckupBucketUrlTCPDNS: string
  // 兜底地址
  fallbackEndpoints: FallbackEndpoints
  // DNS 访问密钥
  ACCESS_KEY_ID: string
  ACCESS_KEY: string
  ACCESS_KEY_SECRET: string
  // AES 密钥
  AES_AK: string
  AES_SK: string
  // 日志
  publishUrlOriginal: string
  sentryDsn: string
}

// 测试环境
export const testNetworkBaseConfig: NetworkBaseConfig = {
  env: EnvType.TEST,
  //  主 http dns
  mainBucketUrlTCPDNS: "nav.loadingworks.com",
  // 备 http dns
  buckupBucketUrlTCPDNS: "6.loadingworks.com",
  // 兜底地址
  fallbackEndpoints: {
    domestic: ["1.12.181.147:8087", "1.12.181.147:8088"],
    overseas: ["1.12.181.147:8087", "1.12.181.147:8088"],
  },
  // DNS 访问密钥
  ACCESS_KEY_ID: "671581",
  ACCESS_KEY: "671581_30158023925312512",
  ACCESS_KEY_SECRET: "0fc2f1c074fd42b3b13f23234297dc68",
  // AES 密钥
  AES_AK: "671581_30158023925312512",
  AES_SK: "0fc2f1c074fd42b3b13f23234297dc68",
  publishUrlOriginal: "",
  sentryDsn: "",
}

// 公共环境
export const publicNetworkBaseConfig: NetworkBaseConfig = {
  env: EnvType.PUBLIC,
  mainBucketUrlTCPDNS: "pddm.joyskyim.com",
  buckupBucketUrlTCPDNS: "pddb.joyskyim.com",
  fallbackEndpoints: {
    domestic: ["120.26.105.148:8087", "120.26.105.148:8087"],
    overseas: ["120.26.105.148:8087", "120.26.105.148:8087"],
  },
  ACCESS_KEY_ID: "676111",
  ACCESS_KEY: "676111_30188605610610688",
  ACCESS_KEY_SECRET: "3ed356f8eb034cff8b8a685961aa9a32",
  // AES 密钥
  AES_AK: "671581_30158023925312512",
  AES_SK: "0fc2f1c074fd42b3b13f23234297dc68",
  publishUrlOriginal: "",
  sentryDsn: "",
}
// 独立环境
export const independentNetworkBaseConfig: NetworkBaseConfig = {
  env: EnvType.INDEPENDENT,
  mainBucketUrlTCPDNS: "pddm.foisonim.com",
  buckupBucketUrlTCPDNS: "pddb.foisonim.com",
  fallbackEndpoints: {
    domestic: ["120.26.105.148:8087", "120.26.105.148:8087"],
    overseas: ["120.26.105.148:8087", "120.26.105.148:8087"],
  },
  ACCESS_KEY_ID: "675821",
  ACCESS_KEY: "675821_30188692837124096",
  ACCESS_KEY_SECRET: "46fb66e164594bec9643b2afb48fb896",
  // AES 密钥
  AES_AK: "671581_30158023925312512",
  AES_SK: "0fc2f1c074fd42b3b13f23234297dc68",
  publishUrlOriginal: "",
  sentryDsn: "",
}
