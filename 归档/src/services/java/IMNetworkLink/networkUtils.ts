import CryptoJS from "crypto-js"
import Storage from "store"
import { v4 as uuidv4 } from "uuid"

import { SystemConfigEnum } from "~/constant"
import { NavMessage, NavMessage_DataType } from "~/proto/nav"
import { bizClient } from "~/services/java/clients"
import { ipv6ToString } from "~/utils/httpDns"
import { upsertOneSystemConfig } from "~/utils/systemConfig"

import { NetworkBaseConfig } from "./networkBaseConfig"
import { OssErrorCode } from "./networkOSSConfig"

export interface OSSUrlItem {
  code: OssErrorCode
  url: string
}

export class IMNetworkUtils {
  TIMEOUT_DURATION = 10000 // 10秒超时
  networkBaseConfig: NetworkBaseConfig

  constructor(networkBaseConfig: NetworkBaseConfig) {
    this.networkBaseConfig = networkBaseConfig
  }

  // 生成AES密钥（SHA-256哈希）
  generateAesKey() {
    const { AES_AK, AES_SK } = this.networkBaseConfig

    // 1. 生成密钥
    const combinedString = AES_AK + AES_SK
    const hash = CryptoJS.SHA256(combinedString)

    // 转换为WordArray格式
    return hash
  }
  // AES加密函数
  encryptWithAES(plaintext: string) {
    // 生成AES密钥（32字节，SHA-256哈希）
    const key = this.generateAesKey()
    // 生成16字节随机IV
    const iv = CryptoJS.lib.WordArray.random(16)

    // 创建加密器并加密
    const encrypted = CryptoJS.AES.encrypt(plaintext, key, {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    })

    // 合并IV和密文
    const ivHex = iv.toString(CryptoJS.enc.Hex)
    const ciphertextHex = encrypted.ciphertext.toString(CryptoJS.enc.Hex)
    const combinedHex = ivHex + ciphertextHex

    // 转换为Base64
    const combinedBytes = CryptoJS.enc.Hex.parse(combinedHex)

    return CryptoJS.enc.Base64.stringify(combinedBytes)
  }

  // Varint 编码
  encodeWithVarintLength(buffer: Uint8Array) {
    let length = buffer.length
    const bytes = []

    // 按照Varint规则编码长度
    while (length > 127) {
      bytes.push((length & 0x7f) | 0x80)
      length >>>= 7
    }
    bytes.push(length)

    // 合并长度字节和消息内容
    const result = new Uint8Array(bytes.length + buffer.length)
    result.set(bytes, 0)
    result.set(buffer, bytes.length)

    return result
  }
  // Varint 解码
  decodeWithVarintLength(buffer: Uint8Array): { length: number; data: Uint8Array } {
    let length = 0
    let shift = 0
    let index = 0

    // 解码 Varint 长度
    while (index < buffer.length) {
      const byte = buffer[index]
      length |= (byte & 0x7f) << shift

      if ((byte & 0x80) === 0) {
        index++
        break
      }

      shift += 7
      index++
    }

    // 提取消息内容
    const data = buffer.slice(index, index + length)

    return {
      length,
      data,
    }
  }

  // tcp 发送消息
  authTCPMessage(appkey: string) {
    const sn = Storage.get(SystemConfigEnum.DEVICE_UUID)
    const nonce = uuidv4()
    const timestamp = Date.now()
    // 是否为公共打包的应用
    const isIndependent = this.networkBaseConfig.env === "independent"

    // app类型 0:公共打包 1:独立打包
    const appType = isIndependent ? 1 : 0

    const signKey = appkey + timestamp + sn + nonce + appType
    const sign = this.encryptWithAES(signKey)

    const payloadObj: NavMessage = {
      dataType: NavMessage_DataType.navAuth,
      dataBody: {
        oneofKind: "auth",
        auth: {
          appkey,
          timestamp,
          sn,
          nonce: nonce,
          sign,
          appType,
        },
      },
    }

    const payload = NavMessage.toBinary(payloadObj)
    const sendBuffer = this.encodeWithVarintLength(payload)

    return sendBuffer
  }

  // 清空本地配置
  async clareLocalOssConfig(loginNetwork: string) {
    if (!loginNetwork) {
      console.log("loginNetwork is null")

      return
    }

    await upsertOneSystemConfig({
      loginNetwork: loginNetwork,
      configOption: SystemConfigEnum.FORWARD_INFO_TIME,
      configVal: "",
    })
    // 更新本地数据
    await upsertOneSystemConfig({
      loginNetwork: loginNetwork,
      configOption: SystemConfigEnum.FORWARD_INFO,
      configVal: "",
    })
    await upsertOneSystemConfig({
      loginNetwork: loginNetwork,
      configOption: SystemConfigEnum.HTTP_NETWORK_NODE,
      configVal: "",
    })
  }

  // 根据当前网络链接后,查询网络所在app类型
  getNetworkAppType() {
    return this.networkBaseConfig.env
  }

  // 格式化DNSURL
  formatDNSURL(url: string, type: "main" | "backup" | "inner", dataSource: "http" | "tcp" = "http"): OSSUrlItem[] {
    const ossUrlList = url.split(",")

    if (ossUrlList.length) {
      return ossUrlList.reduce<OSSUrlItem[]>((acc, curURL, index) => {
        const formatUrl = dataSource === "http" ? this.networkBaseConfig.aliUrl.replace(/%b/g, curURL) : curURL
        let code = OssErrorCode.ALL_FAIL

        switch (type) {
          case "main": {
            if (index === 0) {
              code = OssErrorCode.MAIN_SUCCESS_1
            } else {
              code = OssErrorCode.MAIN_SUCCESS_2
            }

            break
          }
          case "backup": {
            if (index === 0) {
              code = OssErrorCode.BACKUP_SUCCESS_1
            } else {
              code = OssErrorCode.BACKUP_SUCCESS_2
            }

            break
          }
          case "inner": {
            if (index === 0) {
              code = OssErrorCode.INNER_SUCCESS_1
            } else {
              code = OssErrorCode.INNER_SUCCESS_2
            }

            break
          }
          default:
            break
        }

        if (formatUrl) {
          if (dataSource === "tcp") {
            acc.push({ url: `ws://${formatUrl}/nav`, code })
          } else {
            acc.push({ url: `http://${formatUrl}`, code }, { url: `https://${formatUrl}`, code })
          }
        }

        return acc
      }, [])
    }

    return []
  }

  // 手动超时
  createTimeoutPromise(message = "请求超时"): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error(message)), this.TIMEOUT_DURATION)
    })
  }

  // 根据url 获取 阿里dns
  async getAliyunDns(url: string) {
    try {
      const { ACCESS_KEY_ID, ACCESS_KEY_SECRET, ACCESS_KEY } = this.networkBaseConfig
      const timestamp = Date.now()
      const ts = Math.floor(timestamp / 1000)
      const key = CryptoJS.SHA256(ACCESS_KEY_ID + ACCESS_KEY_SECRET + ts + url + ACCESS_KEY).toString()

      const query = {
        name: url,
        // IPv6 地址
        type: 28,
        short: true,
        uid: ACCESS_KEY_ID,
        ak: ACCESS_KEY,
        ts,
        key,
      }

      const resolveRes = await bizClient.system.aliyunResolveDns(query)

      if (resolveRes && resolveRes.data) {
        const value = ipv6ToString(resolveRes.data)

        if (value) {
          return value
        }
      }

      return Promise.reject({ message: "解析失败" })
    } catch (error) {
      console.log(error)

      return Promise.reject(error)
    }
  }

  //
}
