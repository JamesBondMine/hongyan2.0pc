import { S3 } from "@aws-sdk/client-s3"
import OSS from "ali-oss"
import COS from "cos-js-sdk-v5"
import ObsClient from "esdk-obs-browserjs"
import Storage from "store"

import { OssStorage } from "~/constant"
import { BaseService, Client } from "~/services/java/base"
import { getSTSTokenResponse, OSS_CONFIG_TYPE } from "~/services/java/oss-sdk/type"

export class OssService extends BaseService {
  constructor(client: Client) {
    super(client, "")
  }

  getResult<T>(url: string) {
    return this._client.getResult<T>(url)
  }

  async getResultUrl(url: string) {
    return this._client.ossGetResult<any>(url)
  }

  async getSTSToken(): Promise<getSTSTokenResponse> {
    return this._client.postJSON("zim-file/file/v1/getSTS")
  }

  getAliYunOssClient() {
    const stsConfig = Storage.get(OssStorage.STS_CONFIG)
    const httpConfig = Storage.get(OssStorage.HTTP_NETWORK)

    if (!stsConfig || !httpConfig) return

    return new OSS({
      accessKeyId: stsConfig.accessKeyId,
      accessKeySecret: stsConfig.accessKeySecret,
      secure: true, // 从STS服务获取的安全令牌（SecurityToken）。
      stsToken: stsConfig.securityToken, // 填写Bucket名称。
      bucket: httpConfig.data.oss_config_bucket_name,
      endpoint: httpConfig.data.oss_config_end_point,
    })
  }

  getTencentYunOssClient() {
    const stsConfig = Storage.get(OssStorage.STS_CONFIG)
    const httpConfig = Storage.get(OssStorage.HTTP_NETWORK)

    if (!stsConfig || !httpConfig) return

    return new COS({
      UseAccelerate: Boolean(httpConfig.data?.oss_config_end_point), // 指定 true，使用全球加速域名请求
      SecretId: stsConfig.accessKeyId, // sts服务下发的临时 secretId
      SecretKey: stsConfig.accessKeySecret, // sts服务下发的临时 secretKey
      SecurityToken: stsConfig.securityToken, // sts服务下发的临时 SessionToken
    })
  }

  // 华为云配置
  getHuaWeiOssClient() {
    const stsConfig = Storage.get(OssStorage.STS_CONFIG)
    const httpConfig = Storage.get(OssStorage.HTTP_NETWORK)

    if (!stsConfig || !httpConfig) return

    // 是否开启加速
    const isCName = Boolean(httpConfig.data?.oss_obs_custom_domain_put)

    return new ObsClient({
      access_key_id: stsConfig.accessKeyId, // 访问密钥中的SK。
      secret_access_key: stsConfig.accessKeySecret,
      security_token: stsConfig.securityToken,
      // 连接OBS的服务地址。可包含协议类型、域名、端口号。示例：https://your-endpoint:443。
      server: isCName ? httpConfig.data?.oss_obs_custom_domain_put : httpConfig.data?.oss_obs_end_point,
      // 是否通过自定义域名访问OBS服务。默认为false。
      is_cname: isCName,
    })
  }

  // TODO AWS 暂时先不对接
  uploadFileByAWS() {
    const stsConfig = Storage.get(OssStorage.STS_CONFIG)
    const httpConfig = Storage.get(OssStorage.HTTP_NETWORK)

    if (!stsConfig || !httpConfig) return

    const { accessKeyId, accessKeySecret } = stsConfig
    const client = new S3({
      apiVersion: "2006-03-01",
      endpoint: httpConfig.data.oss_config_end_point,
      region: httpConfig.data.oss_config_region_id,
      credentials: {
        accessKeyId,
        secretAccessKey: accessKeySecret,
      },
    })

    return client
  }

  async getThirdPartyOssConfig() {
    //oss_config_type: 0:minio 1:aliyun 2:aws 3:tencent 4:huawei 5:ndnetworks
    const config = Storage.get(OssStorage.HTTP_NETWORK)
    const ossConfigType = config?.data?.oss_config_type as OSS_CONFIG_TYPE
    switch (ossConfigType) {
      case OSS_CONFIG_TYPE.MINIO:
        return {
          type: OSS_CONFIG_TYPE.MINIO, // Minio 暂时不需要配置
          client: {},
        }
      case OSS_CONFIG_TYPE.ALIYUN:
        return {
          type: OSS_CONFIG_TYPE.ALIYUN,
          client: this.getAliYunOssClient(),
        }
      case OSS_CONFIG_TYPE.AWS:
        return {
          type: OSS_CONFIG_TYPE.AWS,
          client: this.uploadFileByAWS(),
        }
      case OSS_CONFIG_TYPE.TENCENT:
        return {
          type: OSS_CONFIG_TYPE.TENCENT,
          client: this.getTencentYunOssClient(),
        }
      case OSS_CONFIG_TYPE.HUAWEI:
        return {
          type: OSS_CONFIG_TYPE.HUAWEI,
          client: this.getHuaWeiOssClient(),
        }
    }
  }

  // 获取判断当前ip地址是否为国内网
  async getIpIsInner() {
    const res = await this.getResult<any>("https://api.vore.top/api/IPdata")

    return res.data
  }
}
