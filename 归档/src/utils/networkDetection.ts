import { t } from "i18next"

import { ossClient } from "~/services/java/clients"
import { IMNavigationService } from "~/services/java/navigation-service/IMNavigationService"
import { NonAutoEnvType } from "~/services/java/navigation-service/networkBaseConfig"

// 检测状态枚举
export enum DetectionStatus {
  PENDING = "pending", // 等待检测
  CHECKING = "checking", // 检测中
  SUCCESS = "success", // 检测成功
  FAILED = "failed", // 检测失败
}

// 检测子项接口
export interface DetectionSubItem {
  name: string // 子项名称
  status: DetectionStatus // 检测状态
  message?: string // 状态消息
  latency?: number // 延迟时间(ms)
  errorCode?: string // 错误码
}

// 检测项接口
export interface DetectionItem {
  name: string // 检测项名称
  status: DetectionStatus // 检测状态
  message?: string // 状态消息
  subItems?: DetectionSubItem[] // 子检测项
  progress?: number // 检测进度 (0-100)
  visible?: boolean // 是否显示该模块
}

// 网络检测结果接口
export interface NetworkDetectionResult {
  networkConnection: DetectionItem // 网络链接
  dnsResolve: DetectionItem // 域名解析
  navigationLink: DetectionItem // 导航链接
  serverConnection: DetectionItem // 服务器链接
  overallProgress: number // 总体进度 (0-100)
}

// 创建初始检测项
const createDetectionItem = (name: string, visible = true): DetectionItem => ({
  name,
  status: DetectionStatus.PENDING,
  subItems: [],
  visible,
})

export class NetworkDetection {
  public static instance: NetworkDetection

  // 企业号配置
  private corporateNumber: string | undefined
  // 网络类型
  private networkType: NonAutoEnvType | undefined
  // 是否已登录
  private isLoggedIn = false

  // 检测结果
  private detectionResult: NetworkDetectionResult = this.createInitialResult()

  // 检测回调函数
  private onProgressCallback?: (result: NetworkDetectionResult) => void

  // 导航服务实例
  private navigationService: IMNavigationService | undefined

  private constructor() {}

  public static getInstance(): NetworkDetection {
    if (!NetworkDetection.instance) {
      NetworkDetection.instance = new NetworkDetection()
    }

    return NetworkDetection.instance
  }

  // 创建初始检测结果
  private createInitialResult(): NetworkDetectionResult {
    return {
      networkConnection: createDetectionItem(t("网络连接情况"), true),
      dnsResolve: createDetectionItem(t("域名解析检测"), true),
      navigationLink: createDetectionItem(t("导航连接检测"), true),
      serverConnection: createDetectionItem(t("服务器连接检测"), true),
      overallProgress: 0,
    }
  }

  public setCorporateNumber(corporateNumber: string): void {
    this.corporateNumber = corporateNumber
    // 更新模块可见性（服务器连接依赖企业号）
    this.updateVisibility()
  }

  public setNetworkType(networkType: NonAutoEnvType): void {
    this.networkType = networkType
  }

  public setIsLoggedIn(isLoggedIn: boolean): void {
    this.isLoggedIn = isLoggedIn
    // 更新模块可见性
    this.updateVisibility()
  }

  public getCorporateNumber(): string | undefined {
    return this.corporateNumber
  }

  public getNetworkType(): NonAutoEnvType | undefined {
    return this.networkType
  }

  public getIsLoggedIn(): boolean {
    return this.isLoggedIn
  }

  // 初始化 链接模块, 实例化导航服务
  public init(isLoggedIn?: boolean): IMNavigationService {
    console.log("==> 初始化导航服务")

    if (!this.networkType) {
      throw new Error("请设置网络类型")
    }

    // 设置登录状态
    if (isLoggedIn !== undefined) {
      this.setIsLoggedIn(isLoggedIn)
    }

    // 重置检测结果
    this.resetDetectionResult()

    let corporateNumber = this.corporateNumber

    if (!corporateNumber) {
      // 使用随机默认的企业号
      corporateNumber = "aa"
    }

    // 创建 保存 导航服务实例
    const navigationService = IMNavigationService.getInstance(this.networkType, corporateNumber)
    this.navigationService = navigationService
    console.log(navigationService.secondPhaseResult)

    return navigationService
  }

  // 设置进度回调
  public setOnProgressCallback(callback: (result: NetworkDetectionResult) => void): void {
    this.onProgressCallback = callback
  }

  // 获取检测结果
  public getDetectionResult(): NetworkDetectionResult {
    return this.detectionResult
  }

  // 重置检测结果
  public resetDetectionResult(): void {
    this.detectionResult = this.createInitialResult()
    // 根据登录状态更新可见性
    this.updateVisibility()
  }

  // 更新模块可见性
  private updateVisibility(): void {
    if (this.isLoggedIn) {
      // 已登录：只显示网络连接和服务器连接
      this.detectionResult.networkConnection.visible = true
      this.detectionResult.dnsResolve.visible = false
      this.detectionResult.navigationLink.visible = false
      this.detectionResult.serverConnection.visible = !!this.corporateNumber
    } else {
      // 未登录：显示所有项
      this.detectionResult.networkConnection.visible = true
      this.detectionResult.dnsResolve.visible = true
      this.detectionResult.navigationLink.visible = true
      this.detectionResult.serverConnection.visible = !!this.corporateNumber
    }
  }

  // 更新检测进度
  private updateProgress(): void {
    // 只计算可见模块的进度
    const items = [
      this.detectionResult.networkConnection,
      this.detectionResult.dnsResolve,
      this.detectionResult.navigationLink,
      this.detectionResult.serverConnection,
    ].filter((item) => item.visible)

    const totalItems = items.length

    if (totalItems === 0) {
      this.detectionResult.overallProgress = 0

      return
    }

    const progressPerItem = 100 / totalItems
    const halfProgressPerItem = progressPerItem / 2

    let totalProgress = 0

    items.forEach((item) => {
      // 成功或失败都认为检测完成
      if (item.status === DetectionStatus.SUCCESS || item.status === DetectionStatus.FAILED) {
        totalProgress += progressPerItem
      } else if (item.status === DetectionStatus.CHECKING) {
        totalProgress += halfProgressPerItem
      }
    })

    this.detectionResult.overallProgress = Math.round(totalProgress)

    // 触发回调
    if (this.onProgressCallback) {
      this.onProgressCallback({ ...this.detectionResult })
    }
  }

  // 通用检测包装器，减少重复代码
  private async executeDetection(
    itemKey: keyof Omit<NetworkDetectionResult, "overallProgress">,
    detectFn: () => Promise<{ status: DetectionStatus; message?: string; subItems: DetectionSubItem[] }>,
  ): Promise<boolean> {
    const item = this.detectionResult[itemKey]

    // 检查是否需要显示此模块
    if (!item.visible) {
      console.log(`==> ${item.name}检测已跳过（不显示）`)

      return false
    }

    console.log(`==> 检测${item.name}`)
    item.status = DetectionStatus.CHECKING
    this.updateProgress()

    try {
      const result = await detectFn()
      this.detectionResult[itemKey] = {
        ...item,
        ...result,
        visible: item.visible,
      }
      this.updateProgress()

      return result.status === DetectionStatus.SUCCESS
    } catch (error: any) {
      console.error(`==> ${item.name}检测失败`, error)
      this.detectionResult[itemKey] = {
        ...item,
        status: DetectionStatus.FAILED,
        message: error.message || `${item.name}异常`,
        subItems: [
          {
            name: item.name,
            status: DetectionStatus.FAILED,
            message: error.message || `${item.name}异常`,
          },
        ],
        visible: item.visible,
      }
      this.updateProgress()

      return false
    }
  }

  // 开始检测
  public async startDetection(): Promise<NetworkDetectionResult> {
    console.log("==> 开始网络检测", { isLoggedIn: this.isLoggedIn })
    this.resetDetectionResult()
    this.updateProgress()

    try {
      // 根据 visible 字段决定是否检测各模块
      // 第一步：检测网络链接
      if (this.detectionResult.networkConnection.visible) {
        await this.checkNetworkConnection()
      }

      // 第二步：检测域名解析
      if (this.detectionResult.dnsResolve.visible) {
        await this.checkDNSResolve()
      }

      // 第三步：检测导航链接
      if (this.detectionResult.navigationLink.visible) {
        await this.checkNavigationLink()
      }

      // 第四步：检测服务器链接
      if (this.detectionResult.serverConnection.visible) {
        await this.checkServerConnection()
      }

      console.log("==> 网络检测完成", this.detectionResult)

      return this.detectionResult
    } catch (error) {
      console.error("==> 网络检测异常:", error)

      return this.detectionResult
    }
  }

  // 1. 检测网络链接
  public async checkNetworkConnection(): Promise<boolean> {
    return this.executeDetection("networkConnection", async () => {
      const subItems: DetectionSubItem[] = []

      try {
        const startTime = Date.now()
        const res = await ossClient.ossService.getIpIsInner()
        const latency = Date.now() - startTime

        console.log("==> 网络链接检测结果", res)

        subItems.push({
          name: "基本网络连接",
          status: DetectionStatus.SUCCESS,
          message: t("网络连接状态正常"),
          latency,
        })

        return {
          status: DetectionStatus.SUCCESS,
          message: "网络连接正常",
          subItems,
        }
      } catch (error: any) {
        console.error("==> 网络链接检测失败", error)

        subItems.push({
          name: "基本网络连接",
          status: DetectionStatus.FAILED,
          message: t("网络连接状态异常"),
        })

        return {
          status: DetectionStatus.FAILED,
          message: t("网络连接状态异常"),
          subItems,
        }
      }
    })
  }

  // 辅助方法：掩码URL显示
  private maskUrl(url: string): string {
    if (!url || url.length <= 6) {
      return url
    }

    // 处理IP地址，去掉端口号
    let processedUrl = url
    const ipPortMatch = url.match(/^(\d+\.\d+\.\d+\.\d+)(:\d+)?$/)

    if (ipPortMatch) {
      // 如果是IP地址格式，只取IP部分，去掉端口
      processedUrl = ipPortMatch[1]
    }

    if (processedUrl.length <= 6) {
      return processedUrl
    }

    const start = processedUrl.substring(0, 3)
    const end = processedUrl.substring(processedUrl.length - 3)
    const middle = "***"

    return `${start}${middle}${end}`
  }

  // 2. 域名解析检测
  public async checkDNSResolve(): Promise<boolean> {
    return this.executeDetection("dnsResolve", async () => {
      if (!this.navigationService) {
        throw new Error("导航服务未初始化")
      }

      const dnsResult = await this.navigationService.getHttpDNS()
      console.log("==> 域名解析结果", dnsResult)

      const subItems: DetectionSubItem[] = []
      const dnsResultCode = dnsResult?.DNSResultCode

      // DNS 状态映射表
      const dnsStatusMap = [
        { primary: DetectionStatus.FAILED, backup: DetectionStatus.FAILED }, // 0
        { primary: DetectionStatus.SUCCESS, backup: DetectionStatus.FAILED }, // 1
        { primary: DetectionStatus.FAILED, backup: DetectionStatus.SUCCESS }, // 2
        { primary: DetectionStatus.SUCCESS, backup: DetectionStatus.SUCCESS }, // 3
      ]

      const statusConfig = dnsStatusMap[dnsResultCode] || {
        primary: DetectionStatus.CHECKING,
        backup: DetectionStatus.CHECKING,
      }

      subItems.push({
        name: "主域名DNS解析",
        status: statusConfig.primary,
        message: statusConfig.primary === DetectionStatus.SUCCESS ? t("主域名DNS解析正常") : t("主域名DNS解析失败"),
      })

      subItems.push({
        name: "备域名DNS解析",
        status: statusConfig.backup,
        message: statusConfig.backup === DetectionStatus.SUCCESS ? t("备域名DNS解析正常") : t("备域名DNS解析失败"),
      })

      const hasValidResult = dnsResult && dnsResult.navList && dnsResult.navList.length > 0

      return {
        status: hasValidResult ? DetectionStatus.SUCCESS : DetectionStatus.FAILED,
        message: hasValidResult ? "域名解析成功" : "域名解析失败",
        subItems,
      }
    })
  }

  // 辅助方法：检查节点是否成功（考虑特殊错误码）
  private isNodeSuccess(item: any): boolean {
    if (item?.success) return true

    // 如果企业号不存在，且请求失败，检查特定错误码
    if (!this.corporateNumber && !item.success && item.errorData?.statusCode) {
      return [200000, 400002].includes(item.errorData.statusCode)
    }

    return false
  }

  // 辅助方法：构建节点检测消息
  private buildNodeMessage(item: any, masked: string): string {
    const nodeLatency = typeof item?.latency === "number" ? item.latency : 0
    const errMsg = item?.errorData?.statusCode
    const isOk = this.isNodeSuccess(item)
    const isTimeout = !!item?.isTimeout

    if (item.isFallback) {
      if (isOk) {
        return t("兜底请求成功，耗时", { url: masked, time: nodeLatency })
      }

      if (isTimeout) {
        return t("兜底请求超时", { url: masked })
      }

      return errMsg ? t("兜底请求失败,错误XX", { url: masked, time: errMsg }) : t("兜底请求失败", { url: masked })
    } else {
      if (isOk) {
        return t("请求成功，耗时", { url: masked, time: nodeLatency })
      }

      if (isTimeout) {
        return t("x请求失败超时", { url: masked })
      }

      return errMsg ? t("x请求失败,错误XX", { url: masked, time: errMsg }) : t("x请求失败", { url: masked })
    }
  }

  // 3. 导航链接检测
  public async checkNavigationLink(): Promise<boolean> {
    return this.executeDetection("navigationLink", async () => {
      const errorData = {
        status: DetectionStatus.FAILED,
        message: "导航链接检测失败",
        subItems: [
          {
            name: "导航链接检测",
            status: DetectionStatus.FAILED,
            message: t("x请求失败", { url: "" }),
          },
        ],
      }

      if (!this.navigationService) {
        return errorData
      }

      const navigationResult = await this.navigationService.testAllWebSocketNodes()

      if (!Array.isArray(navigationResult) || navigationResult.length === 0) {
        return errorData
      }

      const subItems: DetectionSubItem[] = navigationResult.map((item: any, index: number) => {
        const masked = this.maskUrl(item?.url || "")
        const isOk = this.isNodeSuccess(item)
        const nodeLatency = typeof item?.latency === "number" ? item.latency : undefined
        const isTimeout = !!item?.isTimeout

        return {
          name: `节点 ${index + 1}${isTimeout ? " (超时)" : ""}`,
          status: isOk ? DetectionStatus.SUCCESS : DetectionStatus.FAILED,
          message: this.buildNodeMessage(item, masked),
          latency: nodeLatency,
          errorCode: item?.errorData?.errorCode,
        }
      })

      const successCount = navigationResult.filter((r: any) => this.isNodeSuccess(r)).length

      return {
        status: successCount > 0 ? DetectionStatus.SUCCESS : DetectionStatus.FAILED,
        message: successCount > 0 ? "导航链接检测成功" : "未检测到可用的WebSocket节点",
        subItems,
      }
    })
  }

  // 辅助方法：构建服务器节点消息
  private buildServerNodeMessage(item: any, maskedHostname: string, isWS: boolean): string {
    const isOk = !!item?.success
    const nodeLatency = typeof item?.latency === "number" ? item.latency : undefined
    const isTimeout = !!item?.isTimeout

    if (isWS) {
      if (isOk) return t("WS请求成功,耗时", { url: maskedHostname, time: nodeLatency })

      return isTimeout ? t("WS请求超时", { url: maskedHostname }) : t("WS请求失败", { url: maskedHostname })
    } else {
      if (isOk) return t("HTTP请求成功,耗时", { url: maskedHostname, time: nodeLatency })

      return isTimeout ? t("HTTP请求超时", { url: maskedHostname }) : t("HTTP请求失败", { url: maskedHostname })
    }
  }

  // 辅助方法：解析服务器节点URL并获取掩码后的主机名和协议类型
  private parseServerNodeUrl(url: string): { maskedHostname: string; isWS: boolean; typeLabel: string } {
    let maskedHostname = url
    let isWS = false

    try {
      const urlObj = new URL(url)
      const protocol = urlObj.protocol.toLowerCase()
      isWS = protocol === "wss:" || protocol === "ws:"
      maskedHostname = this.maskUrl(urlObj.hostname)
    } catch (e) {
      maskedHostname = this.maskUrl(url)
    }

    const isHTTP = /^https?:\/\//i.test(url)
    const typeLabel = isHTTP ? "HTTP" : isWS ? "WebSocket" : "节点"

    return { maskedHostname, isWS, typeLabel }
  }

  // 4. 服务器链接检测
  public async checkServerConnection(): Promise<boolean> {
    return this.executeDetection("serverConnection", async () => {
      const errorData = {
        status: DetectionStatus.FAILED,
        message: "服务器连接失败",
        subItems: [
          {
            name: "服务器连接失败",
            status: DetectionStatus.FAILED,
            message: t("HTTP请求失败", { url: "" }),
          },
          {
            name: "服务器连接失败",
            status: DetectionStatus.FAILED,
            message: t("WS请求失败", { url: "" }),
          },
        ],
      }

      if (!this.navigationService) {
        return errorData
      }

      const result = await this.navigationService.testAllIMServiceNodes()
      console.log("=>(networkDetection.ts:535) result", result)

      if (!Array.isArray(result) || result.length === 0) {
        return errorData
      }

      const subItems: DetectionSubItem[] = result.map((item: any, index: number) => {
        const url = item?.url || ""
        const { maskedHostname, isWS, typeLabel } = this.parseServerNodeUrl(url)
        const isOk = !!item?.success
        const nodeLatency = typeof item?.latency === "number" ? item.latency : undefined
        const isTimeout = !!item?.isTimeout

        return {
          name: `节点 ${index + 1} (${typeLabel})${isTimeout ? " (超时)" : ""}`,
          status: isOk ? DetectionStatus.SUCCESS : DetectionStatus.FAILED,
          message: this.buildServerNodeMessage(item, maskedHostname, isWS),
          latency: nodeLatency,
        }
      })

      const successCount = result.filter((r: any) => r && r.success).length

      return {
        status: successCount > 0 ? DetectionStatus.SUCCESS : DetectionStatus.FAILED,
        message: successCount > 0 ? "服务器连接检测成功" : "未检测到可用的服务器节点",
        subItems,
      }
    })
  }
}

export const networkDetectionManager = NetworkDetection.getInstance()

export default networkDetectionManager
