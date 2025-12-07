import Storage from "store"

import { LOCAL_LOGIN_USER_DB_VERSION, OssStorage, SystemConfigEnum } from "~/constant"
import { EUsernameType } from "~/services/api"
import { bizClient } from "~/services/java/clients"
import { IMNetworkOSSConfig } from "~/services/java/IMNetworkLink/networkOSSConfig"
import { NonAutoEnvType, EnvType } from "~/services/java/navigation-service/networkBaseConfig"
import { formatAndSortForwardInfo } from "~/services/java/oss"
import { webSocket } from "~/services/java/ossRacing"
import { customDispatchEvent, customEvents, setLoginConfigDB } from "~/utils"
import { getFullAppVersion, jsonParse } from "~/utils/common"
import { isAccessInterface } from "~/utils/service"
import { getOneSystemConfig, upsertOneSystemConfig } from "~/utils/systemConfig"

import {
  independentNetworkBaseConfig,
  NetworkBaseConfig,
  publicNetworkBaseConfig,
  testNetworkBaseConfig,
} from "./networkBaseConfig"

interface ConnectConfig {
  data?: any
  http?: string
  removeProtocolHeaderUrl?: string
  tcp?: any
}

export class IMNetworkLink extends IMNetworkOSSConfig {
  private static instance: IMNetworkLink

  private corporateNumber: string
  private connectConfig: ConnectConfig | null = null

  private retryCount = 0
  private isRetrying = false
  private readonly MAX_RETRIES = 3

  private constructor(networkBaseConfig: NetworkBaseConfig, corporateNumber?: string) {
    super(networkBaseConfig)
    this.corporateNumber = corporateNumber || Storage.get("CORPORATE_NUMBER")
  }
  static getInstance(env?: NonAutoEnvType, corporateNumber?: string) {
    if (env && corporateNumber) {
      if (this.instance) {
        this.instance.stopRetry()
      }

      // 根据环境选择对应的网络配置
      let currentNetworkBaseConfig: NetworkBaseConfig
      switch (env) {
        case EnvType.PUBLIC:
          currentNetworkBaseConfig = publicNetworkBaseConfig
          break
        case EnvType.INDEPENDENT:
          currentNetworkBaseConfig = independentNetworkBaseConfig
          break
        case EnvType.TEST:
        default:
          currentNetworkBaseConfig = testNetworkBaseConfig
          break
      }

      this.instance = new IMNetworkLink(currentNetworkBaseConfig, corporateNumber)
    } else if (!this.instance) {
      // 若 没找到 则使用测试环境的配置
      this.instance = new IMNetworkLink(testNetworkBaseConfig, corporateNumber)
      console.error("未找到实例,使用测试环境配置")
    }

    return this.instance
  }
  private stopRetry() {
    console.log("停止异步重试")
    this.isRetrying = false
    this.retryCount = 0
  }

  // 开始进入企业号
  async startLoginNetwork(isLocal?: boolean) {
    if (!this.corporateNumber) {
      return
    }

    if (isLocal) {
      const result = await this.getLocalNetwork()

      if (result && result.status) {
        return result
      }
    }

    return this.syncGetIMNetwork()
  }

  // 获取本地配置,进入企业号
  async getLocalNetwork() {
    try {
      const packageVersion = getFullAppVersion()

      const appVersion = await getOneSystemConfig(this.corporateNumber, SystemConfigEnum.APP_VERSION)

      if (appVersion !== packageVersion) {
        return undefined
      }

      const localNodes = await getOneSystemConfig(this.corporateNumber, SystemConfigEnum.HTTP_NETWORK_NODE)
      const localOss = await getOneSystemConfig(this.corporateNumber, SystemConfigEnum.FORWARD_INFO)

      if (localNodes && localOss) {
        const localNetworkNode = jsonParse(localNodes)
        const localOssData = jsonParse(localOss)

        this.ossConfig = localOssData
        this.connectConfig = localNetworkNode
        const linkHttp = localNetworkNode.http
        const linkTcp = localNetworkNode.tcp

        if (linkHttp && linkTcp) {
          // 很离谱,必须线使用 短链接,链接异常,否则 webSocket 第一次必然失败
          const httpResult = await this.getSystemConfigV2(linkHttp)

          const removeProtocolHeaderUrl = linkTcp.replace(/^wss:\/\/|\/ws$/g, "")

          const wsResult = await webSocket(removeProtocolHeaderUrl)

          if (httpResult && wsResult) {
            const connectConfig = await this.handleConnectionResult(httpResult, wsResult)

            if (connectConfig) {
              return { message: "加入服务器成功", status: true, errorCode: "" }
            }
          }
        }
      }
    } catch (error) {
      console.log(error)
    }
  }

  // 同步, 进入企业号
  async syncGetIMNetwork(): Promise<any> {
    // 如果正在异步重试，先停止异步重试
    if (this.isRetrying) {
      this.stopRetry()
    }

    console.log("开始,同步获取IM连接")
    await this.clareLocalOssConfig(this.corporateNumber)

    try {
      await this.getOSSConfigServer(this.corporateNumber)

      return await this.racingOssConfig()
    } catch (error) {
      console.error("获取DNS OSS失败:", error)

      // 同步失败后启动异步重试
      // this.asyncGetIMConnect()

      return error
    }
  }

  // 已经 查询到 OSS 企业号相关配置, 竞速长/短链接 获取最优链路
  async racingOssConfig() {
    try {
      const httpResult = await this.racingShortLink()
      const wsResult = await this.racingWebSocket()

      if (httpResult && wsResult) {
        const connectConfig = await this.handleConnectionResult(httpResult, wsResult)

        if (connectConfig) {
          return { message: "加入服务器成功", status: true, errorCode: "" }
        }
      }
    } catch (error) {
      console.error("获取DNS OSS失败:", error)

      return error
    }
  }

  // 获取企业号配置
  async getSystemConfigV2(url: string) {
    return bizClient.system.getSystemConfigV2(url).then((res) => {
      if (!res?.data?.data) {
        throw {
          message: "获取配置失败",
          message1: "企业号配置数据为空",
          message2: res?.data?.message,
          status: false,
          errorCode: "11",
        }
      }

      const cleanUrl = url.replace(/^https?:\/\//, "")

      return {
        data: res.data.data,
        http: url,
        removeProtocolHeaderUrl: cleanUrl,
      }
    })
  }

  // 链接成功后处理数据
  private async handleConnectionResult(
    httpResult: ConnectConfig,
    wsResult: string,
  ): Promise<ConnectConfig | undefined> {
    let connectConfig: ConnectConfig = {}

    connectConfig = httpResult

    console.log("httpResult", httpResult)

    connectConfig = { ...connectConfig, tcp: wsResult }
    console.log("connectConfig", connectConfig)

    if (connectConfig) {
      this.connectConfig = connectConfig
      console.log(`链路选择完成,最优链路, http:${httpResult.http}, tcp:${wsResult}`)
      Storage.set(OssStorage.OSS_CONFIG, this.ossConfig)
      Storage.set(OssStorage.HTTP_NETWORK, connectConfig)
      Storage.set(OssStorage.CORPORATE_NUMBER, this.corporateNumber)

      customDispatchEvent(customEvents.UPDATE_HTTP)
      await this.saveLocalOssConfig()

      return connectConfig
    }
  }

  // 链接成功后,将数据进行本地存储
  async saveLocalOssConfig() {
    if (this.ossConfig && this.corporateNumber && this.connectConfig) {
      const pointsRes = JSON.stringify(this.ossConfig)
      await upsertOneSystemConfig({
        loginNetwork: this.corporateNumber,
        configOption: SystemConfigEnum.FORWARD_INFO_TIME,
        configVal: Date.now().toString(),
      })
      // 更新本地数据
      await upsertOneSystemConfig({
        loginNetwork: this.corporateNumber,
        configOption: SystemConfigEnum.FORWARD_INFO,
        configVal: pointsRes,
      })
      await upsertOneSystemConfig({
        loginNetwork: this.corporateNumber,
        configOption: SystemConfigEnum.HTTP_NETWORK_NODE,
        configVal: JSON.stringify(this.connectConfig),
      })
      const packageVersion = getFullAppVersion()

      await upsertOneSystemConfig({
        loginNetwork: this.corporateNumber,
        configOption: SystemConfigEnum.APP_VERSION,
        configVal: packageVersion,
      })
      // 记录企业号, 下次打卡,直接当最后一次登录信息获取
      setLoginConfigDB({
        loginType: EUsernameType.ACCOUNT,
        loginAccount: "",
        password: undefined,
        deleteTableUnique: LOCAL_LOGIN_USER_DB_VERSION,
      })
    }
  }

  // 根据OSS 数据 进行 短链接竞速 获取企业号配置信息
  async racingShortLink() {
    if (!this.ossConfig) {
      throw { message: "未找到企业号OSS文件", status: false, code: "20001", errorCode: this.DNSOSSErrorCode + "01" }
    }

    let prevError: any = undefined
    const allDNSList = formatAndSortForwardInfo(this.ossConfig) || []

    if (!allDNSList.length) {
      // 所有优先级组都失败
      throw {
        message: "获取配置失败",
        message1: "此组 oss 数据 没有获取到有效地址",
        status: false,
        code: "20002",
        errorCode: this.DNSOSSErrorCode + "10",
      }
    }

    for (const urlList of allDNSList) {
      if (!urlList.length) break

      try {
        const promises = urlList.map((url: string) => {
          return Promise.race([this.getSystemConfigV2(url), this.createTimeoutPromise("短链接请求超时")])
        })

        const result = await Promise.any(promises)

        if (result) return result
      } catch (error: any) {
        const errors = error.errors || []

        // 检查接口访问异常
        if (errors.every((err: any) => isAccessInterface(err.code))) {
          continue // 继续尝试下一优先级组
        }

        // 检查数据异常
        const validErrors = errors.filter((err: any) => !isAccessInterface(err.code))

        if (validErrors.every((err: any) => err.errorCode === "11")) {
          prevError = {
            message: "获取配置失败",
            message1: "企业号配置数据为空",
            status: false,
            code: "20001",
            errors,
            errorCode: this.DNSOSSErrorCode + "11",
          }
        }
      }
    }

    if (prevError) {
      throw prevError
    }

    // 所有优先级组都失败
    throw {
      message: "获取配置失败",
      message1: "获取企业号配置失败",
      status: false,
      code: "20002",
      errorCode: this.DNSOSSErrorCode + "10",
    }
  }

  // 根据OSS 数据 进行 长链接接竞速 获取企业号配置信息
  async racingWebSocket(): Promise<any> {
    if (!this.ossConfig) {
      throw { message: "未找到企业号OSS文件", status: false, code: "20001", errorCode: this.DNSOSSErrorCode + "01" }
    }

    const allDNSList = formatAndSortForwardInfo(this.ossConfig) || []
    for (const urlList of allDNSList) {
      if (!urlList.length) break

      try {
        const httpIps = urlList.map(async (urlStr: string) => {
          const removeProtocolHeaderUrl = urlStr.replace(/^https?:\/\//, "")

          return Promise.race([webSocket(removeProtocolHeaderUrl), this.createTimeoutPromise("WebSocket连接超时")])
            .then((res: any) => {
              console.log(`WebSocket连接成功: ${removeProtocolHeaderUrl}`)

              return res
            })
            .catch((error: any) => {
              console.error(`WebSocket连接失败: ${removeProtocolHeaderUrl}`, error)
              throw {
                url: removeProtocolHeaderUrl,
                error: error.message || "连接失败",
                code: error.code || "CONNECTION_ERROR",
              }
            })
        })

        const result = await Promise.any(httpIps)

        if (result) {
          console.log("WebSocket竞速成功，选择最快节点")

          return result
        }
      } catch (error: any) {
        console.error("当前优先级组WebSocket竞速失败:", error)
      }
    }

    throw {
      message: "IM连接失败",
      status: false,
      code: "20003",
      errorCode: this.DNSOSSErrorCode + "20",
    }
  }

  // 异步重试
  async asyncGetIMConnect() {
    if (this.isRetrying) {
      console.log("已有异步重试正在进行中")

      return
    }

    console.log("异步获取IM连接")

    this.isRetrying = true
    this.retryCount = 0
    this.retry()
  }

  // 重试
  private async retry() {
    if (!this.isRetrying) {
      console.log("停止异步连接")

      return
    }

    while (this.retryCount < this.MAX_RETRIES && this.isRetrying) {
      const success = await this.attemptConnection()

      if (success) {
        console.log("异步连接成功")
        this.stopRetry()

        return
      }

      this.retryCount++

      if (this.retryCount < this.MAX_RETRIES) {
        console.log(`进行第 ${this.retryCount + 1} 次尝试`)
      }
    }

    if (this.isRetrying) {
      console.log("异步连接重试次数已达上限")
      this.stopRetry()
    }
  }

  // 异步尝试连接
  private async attemptConnection(): Promise<boolean> {
    try {
      await this.getOSSConfigServer(this.corporateNumber)

      const httpResult = await this.racingShortLink()
      const wsResult = await this.racingWebSocket()

      let connectConfig = undefined

      if (httpResult && wsResult) {
        connectConfig = await this.handleConnectionResult(httpResult, wsResult)
      }

      return !!connectConfig
    } catch (error) {
      console.error(`第 ${this.retryCount + 1} 次连接尝试失败:`, error)

      return false
    }
  }
}
