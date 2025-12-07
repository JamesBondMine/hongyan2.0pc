import { NavMessage, NavMessage_DataType } from "~/proto/nav"
import { ossClient } from "~/services/java/clients"
import { encryptMd5, ossDecryptAES } from "~/utils"
import { disableSystemProxy, enableSystemProxy } from "~/utils/systemConfig"

import { NetworkBaseConfig } from "./networkBaseConfig"
import { IMNetworkUtils } from "./networkUtils"
import type { OSSUrlItem } from "./networkUtils"
enum LinkCodeError {
  ALL_FAIL = "0", // 全部失败
  ALL_SUCCESS = "3", // 全部成功
  MAIN_SUCCESS = "1", // 主dns成功
  BACKUP_SUCCESS = "2", // 副dns成功
  ALL_TCP_SUCCESS = "4", // 全部成功TCPDNS
  MAIN_TCP_SUCCESS = "5", // 主TCPDNS成功
  BACKUP_TCP_SUCCESS = "6", // 副TCPDNS成功
}
export enum OssErrorCode {
  ALL_FAIL = "0", // 0: 所有失败
  MAIN_SUCCESS_1 = "1", //  主dns_主成功
  MAIN_SUCCESS_2 = "2", //  主dns_副成功
  BACKUP_SUCCESS_1 = "3", //  副dns_主成功
  BACKUP_SUCCESS_2 = "4", //  副dns_副成功
  INNER_SUCCESS_1 = "5", //  内置dns_主成功
  INNER_SUCCESS_2 = "6", //  内置dns_副成功
  AWS_SUCCESS = "7", //  亚马逊成功
}
// 定义接口和类型
interface OSSConfig {
  errorCode?: string
  [key: string]: any
}
export class IMNetworkOSSConfig extends IMNetworkUtils {
  tcpDNSList: OSSUrlItem[] = []
  httpDNSList: OSSUrlItem[] = []
  DNSOSSErrorCode = "00"
  ossConfig: OSSConfig | null = null

  constructor(networkBaseConfig: NetworkBaseConfig) {
    super(networkBaseConfig)
  }

  async getOSSConfigServer(loginNetwork: string) {
    try {
      const result = await this.gerTCPOSSConfig(loginNetwork)

      if (!result) {
        await this.getHTTPOSSConfig(loginNetwork)
      }

      // await this.getHTTPOSSConfig(loginNetwork)
    } catch (e) {
      console.error("OSS失败:", e)
      // 同步失败后启动异步重试

      throw e
    }
  }

  async getHTTPOSSConfig(loginNetwork: string) {
    try {
      // 启用系统代理
      await enableSystemProxy()

      const resultDNSURLList = await this.getHttpDNSListServer()

      if (resultDNSURLList.length) {
        const resultOSSConfig = await this.racingOssConfigHTTP(resultDNSURLList, loginNetwork)
        console.log("=>(networkOSSConfig.ts:43) resultOSSCOnfig", resultOSSConfig)
      }

      // 禁用系统代理
      await disableSystemProxy()
    } catch (e) {
      console.error("OSS失败:", e)
      // 禁用系统代理
      await disableSystemProxy()
      // 同步失败后启动异步重试

      throw e
    }
  }

  async gerTCPOSSConfig(loginNetwork: string) {
    try {
      await this.getTCPDNSListServer()

      return await this.racingOssConfigTCP(loginNetwork)
    } catch (e) {
      console.error("OSS失败:", e)
    }

    return false
  }

  async getHttpDNSListServer() {
    try {
      const { mainBucketUrl, buckupBucketUrl, innerBucket, awsUrl } = this.networkBaseConfig

      const result = await Promise.allSettled([this.getAliyunDns(mainBucketUrl), this.getAliyunDns(buckupBucketUrl)])
      // 跟进结果将错误码记录
      this.handelDNSCode(result[0], result[1])

      const allDNSList = result.reduce<OSSUrlItem[]>((acc, cur, index, array) => {
        if (index === array.length - 1) {
          acc.push(...this.formatDNSURL(innerBucket, "inner"))
        }

        if (cur.status === "fulfilled" && cur.value) {
          acc.push(...this.formatDNSURL(cur.value, index === 0 ? "main" : "backup"))
        }

        return acc
      }, [])

      // 预埋 aws地址
      const default_aws = [`http://${awsUrl}`, `https://${awsUrl}`]

      default_aws.forEach((url) => {
        allDNSList.push({ url, code: OssErrorCode.AWS_SUCCESS })
      })
      this.httpDNSList = allDNSList

      return allDNSList
    } catch (e) {
      console.error("获取DNS IP列表失败:", e)
      throw e
    }
  }

  // 获取 TCP DNS
  async getTCPDNSListServer() {
    try {
      const { mainBucketUrlTCPDNS, buckupBucketUrlTCPDNS, innerBucketTCPDNS } = this.networkBaseConfig
      console.log("networkBaseConfig", this.networkBaseConfig)

      if (!mainBucketUrlTCPDNS || !buckupBucketUrlTCPDNS) {
        console.error("TCPDNS配置错误", this.networkBaseConfig)

        return false
      }

      const promiseList = [mainBucketUrlTCPDNS, buckupBucketUrlTCPDNS].reduce<any>((acc, cur) => {
        if (cur) {
          acc.push(this.getAliyunDns(cur))
        }

        return acc
      }, [])

      const result = await Promise.allSettled(promiseList)

      this.handelDNSOSSErrorCode("dns", LinkCodeError.MAIN_TCP_SUCCESS)
      const allDNSList = result.reduce<OSSUrlItem[]>((acc, cur, index, array) => {
        if (cur.status === "fulfilled" && cur.value) {
          acc.push(...this.formatDNSURL(cur.value, index === 0 ? "main" : "backup", "tcp"))
        }

        if (index === array.length - 1 && innerBucketTCPDNS) {
          acc.push(...this.formatDNSURL(innerBucketTCPDNS, "inner", "tcp"))
        }

        return acc
      }, [])
      this.tcpDNSList = allDNSList
      // 标记使用的是哪个

      console.log("=>(netWorkLink.ts:664) result", result)
    } catch (e) {
      console.error("获取DNS IP列表失败:", e)
    }
  }

  // tcp 竞速

  async racingOssConfigTCP(loginNetwork: string) {
    if (!this.tcpDNSList.length) {
      return false
    }

    try {
      const message = this.authTCPMessage(loginNetwork)

      const ossTCPPromise = this.tcpDNSList.map((item) => {
        return this.getOSSConfigTCP(item, loginNetwork, message)
      })
      const res = await Promise.any(ossTCPPromise)
      console.log("长链接 TCP 返回结果", res)

      if (res.data) {
        this.ossConfig = res.data
        this.handelDNSOSSErrorCode("oss", res.code)

        return true
      }
    } catch (error: any) {
      // TODO: 目前只处理成功的,
      const errors = error.errors || [error]
      console.log("=>(networkOSSConfig.ts:114) errors", errors)
    }

    return false
  }

  // tcp 获取OSS配置
  async getOSSConfigTCP(url: OSSUrlItem, loginNetwork: string, sendMessage: Uint8Array): Promise<any> {
    return new Promise((resolve, reject) => {
      // const wsUrl = `ws://1.12.181.147:8088/nav`
      const wsUrl = url.url
      let timeoutId: any

      let ws: WebSocket | null = null

      // 设置超时计时器
      // eslint-disable-next-line prefer-const
      timeoutId = window.setTimeout(() => {
        console.log("WebSocket 连接超时")

        if (ws && ws.readyState !== WebSocket.CLOSED) {
          ws.close()
        }
      }, this.TIMEOUT_DURATION)

      try {
        ws = new WebSocket(wsUrl)

        ws.onopen = () => {
          console.log("WebSocket 连接已建立", wsUrl)

          if (ws) {
            ws.send(sendMessage)
          }
        }

        ws.onclose = () => {
          console.log("WebSocket 连接已关闭", wsUrl)

          // 清除超时计时器
          if (timeoutId) {
            clearTimeout(timeoutId)
          }

          reject({ message: "WebSocket 连接失败", url: wsUrl, status: false, readyState: 3 })
        }

        ws.onmessage = async (event) => {
          const arrayBuffer = await event.data.arrayBuffer()
          const payload = new Uint8Array(arrayBuffer)

          // 解码带长度前缀的消息
          const { data: messageData } = this.decodeWithVarintLength(payload)

          const result = NavMessage.fromBinary(messageData)
          console.log("WebSocket 接收消息", { result, wsUrl })

          if (result.dataType === NavMessage_DataType.navAuthAck && result.dataBody.oneofKind === "authAck") {
            if (result.dataBody.authAck.code === 401) {
              reject({
                message: "企业号获取配置失败",
                message1: "未找到企业号OSS文件",
                status: false,
                code: 404,
              })
              ws?.close()
            } else if (result.dataBody.authAck.code === 200) {
              if (result.dataBody.authAck.data?.navEncryptStr) {
                const ossConfig = result.dataBody.authAck.data.navEncryptStr

                if (ossConfig) {
                  const ossConfigData = ossDecryptAES(ossConfig, encryptMd5(loginNetwork))
                  // console.log("=>(netWorkLink.ts:740) ossConfigData", ossConfigData)

                  if (ossConfigData.errorCode === "03") {
                    reject({
                      message: "企业号OSS数据格式错误",
                      status: false,
                      errorCode: "03",
                    })
                    ws?.close()
                  } else if (ossConfigData) {
                    resolve({
                      data: ossConfigData,
                      url: url.url,
                      code: url.code,
                    })

                    ws?.close()
                  }
                }
              } else {
                reject({
                  message: "oss数据返回异常",
                  status: false,
                  errorCode: "02",
                })
                ws?.close()
              }
            }
          }

          // 收到消息后清除超时计时器
          if (timeoutId) {
            clearTimeout(timeoutId)
          }
        }

        ws.onerror = (error) => {
          console.log("??/?", ws)
          console.log("WebSocket 连接失败", error)

          // 发生错误时清除超时计时器
          if (timeoutId) {
            clearTimeout(timeoutId)
          }

          if (ws) {
            ws.close()
          }
        }
      } catch (error) {
        console.log("WebSocket 创建失败", error)

        // 创建失败时清除超时计时器
        if (timeoutId) {
          clearTimeout(timeoutId)
        }

        reject({ message: "WebSocket 连接失败", status: false, readyState: 3 })
      }
    })
  }

  // http 竞速 获取 oss 配置
  async racingOssConfigHTTP(allDNSList: OSSUrlItem[], loginNetwork: string) {
    if (!allDNSList.length || !loginNetwork) {
      console.log("没有获取到DNS IP列表，请检查网络设置")

      return
    }

    const ossHttpList = allDNSList.map((url: OSSUrlItem) => {
      const baseUrl = url.url.replace(/%s/g, loginNetwork)

      return Promise.race([ossClient.ossService.getResultUrl(baseUrl), this.createTimeoutPromise("OSS配置请求超时")])
        .then((res: any) => {
          if (!res?.data) {
            throw {
              message: "oss数据返回异常",
              status: false,
              errorCode: "02",
            }
          }

          const decryptForwardInfo = ossDecryptAES(res.data, encryptMd5(loginNetwork))

          if (decryptForwardInfo.errorCode === "03") {
            throw {
              message: "企业号OSS数据格式错误",
              status: false,
              errorCode: "03",
            }
          }

          return { data: decryptForwardInfo, url: baseUrl, code: url.code }
        })
        .catch((error: any) => {
          throw {
            code: error.code || "TIMEOUT",
            message: error.message || "请求超时",
            errorCode: error.errorCode || "00",
          }
        })
    })

    try {
      const res = await Promise.any(ossHttpList)

      this.ossConfig = res.data
      this.handelDNSOSSErrorCode("oss", res.code)

      return res.data
    } catch (error: any) {
      const errors = error.errors || [error]

      // 检查是否存在企业号
      const isAbsence = errors.some((err: any) => err.code === "ERR_BAD_REQUEST")

      if (isAbsence) {
        throw {
          message: "企业号获取配置失败",
          message1: "未找到企业号OSS文件",
          status: false,
          code: 404,
          errors,
          errorCode: this.DNSOSSErrorCode + "01",
        }
      }

      // 检查数据异常
      const ossRacingSuccess = errors.filter((err: any) => err.code !== "ERR_NETWORK")
      const allOssRacingDataError = ossRacingSuccess.every((err: any) => err.errorCode === "02")
      const allOssDecryptAESError = ossRacingSuccess.every((err: any) => err.errorCode === "03")

      if (ossRacingSuccess.length && allOssRacingDataError) {
        throw {
          message: "服务器连接失败",
          message1: "企业号数据异常",
          status: false,
          code: "20001",
          errors,
          errorCode: this.DNSOSSErrorCode + "02",
        }
      }

      if (ossRacingSuccess.length && allOssDecryptAESError) {
        throw {
          message: "服务器连接失败",
          message1: "企业号OSS数据解密异常",
          status: false,
          code: "20001",
          errors,
          errorCode: this.DNSOSSErrorCode + "03",
        }
      }

      // 其他错误
      throw {
        message: "服务器连接失败",
        message1: "获取内置桶配置失败",
        status: false,
        code: "20002",
        errorCode: this.DNSOSSErrorCode + "00",
        errors,
      }
    }
  }

  // 记录 dns 和 oss 错误码
  handelDNSOSSErrorCode(type: "dns" | "oss", value: LinkCodeError | OssErrorCode) {
    const [y1, y2] = [...this.DNSOSSErrorCode]

    if (type === "dns") {
      this.DNSOSSErrorCode = `${value}${y2}`
    } else if (type === "oss") {
      this.DNSOSSErrorCode = `${y1}${value}`
    }
  }

  // 处理 dns 错误码
  handelDNSCode(
    mainResult: PromiseSettledResult<string | undefined>,
    backupResult: PromiseSettledResult<string | undefined>,
  ) {
    if (mainResult.status === "fulfilled" && backupResult.status === "fulfilled") {
      this.handelDNSOSSErrorCode("dns", LinkCodeError.ALL_SUCCESS)
    } else if (mainResult.status === "rejected" && backupResult.status === "rejected") {
      this.handelDNSOSSErrorCode("dns", LinkCodeError.ALL_FAIL)
    } else if (mainResult.status === "fulfilled" && backupResult.status === "rejected") {
      this.handelDNSOSSErrorCode("dns", LinkCodeError.MAIN_SUCCESS)
    } else if (mainResult.status === "rejected" && backupResult.status === "fulfilled") {
      this.handelDNSOSSErrorCode("dns", LinkCodeError.BACKUP_SUCCESS)
    }
  }
}
