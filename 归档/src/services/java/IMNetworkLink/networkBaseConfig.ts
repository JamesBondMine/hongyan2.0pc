import { NonAutoEnvType, EnvType } from "~/services/java/navigation-service/networkBaseConfig"

export type NetworkBaseConfig = {
  // 应用环境
  env: NonAutoEnvType
  aliUrl: string
  awsUrl: string
  mainBucketUrl: string
  buckupBucketUrl: string
  innerBucket: string
  mainBucketUrlTCPDNS: string
  buckupBucketUrlTCPDNS: string
  innerBucketTCPDNS: string
  ACCESS_KEY_ID: string
  ACCESS_KEY: string
  ACCESS_KEY_SECRET: string
  AES_AK: string
  AES_SK: string
}
// 测试环境
export const testNetworkBaseConfig: NetworkBaseConfig = {
  env: EnvType.TEST,
  // 请求路径
  aliUrl: "%b/lx/%s/navpoint",
  // aws 地址
  awsUrl: "lxpoint.s3.ap-southeast-1.amazonaws.com/lx/%s/navpoint",
  mainBucketUrl: "ana.pinned.cn",
  // 备bucket
  buckupBucketUrl: "anas.pinned.cn",
  // 内置 bucket
  innerBucket: "lxpoint.oss-cn-hangzhou.aliyuncs.com,cidna.tos-cn-guangzhou.volces.com",
  // 主bucket tcp dns
  mainBucketUrlTCPDNS: "nav.loadingworks.com",
  // 备bucket tcp dns
  buckupBucketUrlTCPDNS: "6.loadingworks.com",
  // 内置 bucket tcp dns
  innerBucketTCPDNS: "",
  // DNS 访问密钥
  ACCESS_KEY_ID: "671581",
  ACCESS_KEY: "671581_30158023925312512",
  ACCESS_KEY_SECRET: "0fc2f1c074fd42b3b13f23234297dc68",
  // AES 密钥
  AES_AK: "671581_30158023925312512",
  AES_SK: "0fc2f1c074fd42b3b13f23234297dc68",
}
// 公共环境
export const publicNetworkBaseConfig: NetworkBaseConfig = {
  env: EnvType.PUBLIC,
  aliUrl: "%b/ale/com_%s/navpoint",
  awsUrl: "dacink.s3.ap-southeast-1.amazonaws.com/ale/com_%s/navpoint",
  mainBucketUrl: "daily.waitim.com",
  buckupBucketUrl: "weekly.waitim.com",
  innerBucket: "sdfkoja.oss-cn-hangzhou.aliyuncs.com,fkldfgsdw.tos-cn-guangzhou.volces.com",
  mainBucketUrlTCPDNS: "nav.loadpub.com",
  buckupBucketUrlTCPDNS: "pubbak.loadpub.com",
  innerBucketTCPDNS: "",
  ACCESS_KEY_ID: "676111",
  ACCESS_KEY: "676111_30188605610610688",
  ACCESS_KEY_SECRET: "3ed356f8eb034cff8b8a685961aa9a32",
  // AES 密钥
  AES_AK: "671581_30158023925312512",
  AES_SK: "0fc2f1c074fd42b3b13f23234297dc68",
}
// 独立环境
export const independentNetworkBaseConfig: NetworkBaseConfig = {
  env: EnvType.INDEPENDENT,
  aliUrl: "%b/duct/com_%s/navpoint",
  awsUrl: "danav.s3.ap-southeast-1.amazonaws.com/duct/com_%s/navpoint",
  mainBucketUrl: "daily.bailim.net",
  buckupBucketUrl: "weekly.bailim.net",
  innerBucket: "sdfkoja.oss-cn-hangzhou.aliyuncs.com,xdfvgjmin.tos-cn-guangzhou.volces.com",
  mainBucketUrlTCPDNS: "nav.load-pack.com",
  buckupBucketUrlTCPDNS: "pribak.load-pack.com",
  innerBucketTCPDNS: "23.154.107.225:8088",
  ACCESS_KEY_ID: "675821",
  ACCESS_KEY: "675821_30188692837124096",
  ACCESS_KEY_SECRET: "46fb66e164594bec9643b2afb48fb896",
  // AES 密钥
  AES_AK: "671581_30158023925312512",
  AES_SK: "0fc2f1c074fd42b3b13f23234297dc68",
}
