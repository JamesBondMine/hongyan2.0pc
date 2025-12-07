import Storage from "store"

import { LOCAL_LOGIN_USER_DB_VERSION, OssStorage, SystemConfigEnum } from "~/constant"
import { EUsernameType } from "~/services/api"
import { ossClient } from "~/services/java/clients"
import { getCachedNetworkConfigByEnvironment } from "~/services/java/navigation-service/cacheFallbackEndpoints"
import { EnvType } from "~/services/java/navigation-service/networkBaseConfig"
import { customDispatchEvent, customEvents, setLoginConfigDB } from "~/utils"
import { getFullAppVersion } from "~/utils/common"
import { upsertOneSystemConfig } from "~/utils/systemConfig"

import { HTTOPDNSResult, HttpDNSModule, NavURLItem } from "./modules/HttpDNSModule"
import { NodeSelectionModule, SelectionStrategy } from "./modules/NodeSelectionModule"
import { NodeInfo, WebSocketRacingModule } from "./modules/WebSocketRacingModule"
import {
  FallbackEndpoints,
  independentNetworkBaseConfig,
  NetworkBaseConfig,
  NetworkEnvironment,
  publicNetworkBaseConfig,
  testNetworkBaseConfig,
} from "./networkBaseConfig"

/**
 * 导航服务配置接口
 */
export interface NavigationConfig {
  timeout: number
  maxRetries: number
  racingTimeout: number
  maxConcurrent: number
  selectionStrategy: SelectionStrategy
}

/**
 * 导航服务结果接口
 */
export interface NavigationResult {
  status: boolean
  message?: string
  errorCode?: string
  error?: string
}

/**
 * IM导航服务单例类
 * 负责协调HTTP DNS解析、WebSocket竞速和节点选择三个模块
 */
export class IMNavigationService {
  private static instance: IMNavigationService | null = null
  private networkConfig: NetworkBaseConfig
  private httpDNSModule: HttpDNSModule
  private webSocketRacingModule: WebSocketRacingModule
  private nodeSelectionModule: NodeSelectionModule
  private corporateAppId: string

  // 当前网络环境是否在国内
  private isInChina = true
  // 日志
  private publishUrlOriginal: string
  // sentry
  private sentryDsn: string
  // 兜底地址
  private fallbackEndpoints: FallbackEndpoints
  // 第二部分结果缓存
  secondPhaseResult: NodeInfo | null = null
  // 异步网络质量检测状态
  private asyncNetworkQualityStatus: {
    isRunning: boolean
    startTime: number | null
    results: any | null
  } = {
    isRunning: false,
    startTime: null,
    results: null,
  }

  // 导航地址 错误code
  private navURLErrorCode = "00"

  // dns 导航 列表
  private navURLs: NavURLItem[] = []

  private constructor(environment: NetworkEnvironment, corporateAppId: string) {
    this.corporateAppId = corporateAppId
    this.networkConfig = this.getNetworkConfigByEnvironment(environment)
    this.publishUrlOriginal = this.networkConfig.publishUrlOriginal
    this.sentryDsn = this.networkConfig.sentryDsn
    this.fallbackEndpoints = this.networkConfig.fallbackEndpoints

    // 初始化各个模块
    this.httpDNSModule = new HttpDNSModule(this.networkConfig)
    this.webSocketRacingModule = new WebSocketRacingModule(corporateAppId, this.networkConfig)
    this.nodeSelectionModule = new NodeSelectionModule()

    this.getFallbackIP(environment)
  }

  /**
   * 获取单例实例
   * @param environment 网络环境
   * @param corporateAppId 企业号
   * @returns IMNavigationService实例
   */
  public static getInstance(environment?: NetworkEnvironment, corporateAppId?: string): IMNavigationService {
    if (!IMNavigationService.instance) {
      if (!environment || !corporateAppId) {
        throw new Error("首次初始化必须提供环境参数,或企业号")
      }

      IMNavigationService.instance = new IMNavigationService(environment, corporateAppId)
    } else if (environment && corporateAppId) {
      if (
        IMNavigationService.instance.corporateAppId === corporateAppId &&
        IMNavigationService.instance.networkConfig.env === environment
      ) {
        return IMNavigationService.instance
      }

      // 如果已存在实例且传入了环境参数，清空缓存并重新实例化
      console.log(
        `检测到环境切换请求: ${IMNavigationService.instance.networkConfig.env} -> ${
          environment + "--" + corporateAppId
        }`,
      )
      IMNavigationService.instance = new IMNavigationService(environment, corporateAppId)
    }

    return IMNavigationService.instance
  }

  /**
   * 根据环境获取网络配置
   * @param environment 网络环境
   * @returns 网络配置
   */
  private getNetworkConfigByEnvironment(environment: NetworkEnvironment): NetworkBaseConfig {
    switch (environment) {
      case EnvType.TEST:
        return testNetworkBaseConfig
      case EnvType.PUBLIC:
        return publicNetworkBaseConfig
      case EnvType.INDEPENDENT:
        return independentNetworkBaseConfig
      default:
        throw new Error(`不支持的环境类型: ${environment}`)
    }
  }

  /**
   * 第一部分：获取HTTP DNS解析结果
   * @returns DNS解析结果
   */
  public async getHttpDNS(): Promise<HTTOPDNSResult> {
    const result = await this.httpDNSModule.getHttpDNS()
    this.navURLs = result.navList

    return result
  }

  /**
   * 第二部分：使用WebSocket竞速获取最快响应的节点信息
   * @param nodes 节点列表
   * @returns 最快响应的节点信息
   */
  public async racingWebSocketNodes(nodes: NavURLItem[]): Promise<NodeInfo | null> {
    this.webSocketRacingModule.setRegion(this.isInChina)

    const result = await this.webSocketRacingModule.racingWebSocketNodes(nodes)
    // 保存第二部分结果到实例变量
    this.secondPhaseResult = result

    return result
  }

  // 第二部分: 测试所有节点
  public async testAllWebSocketNodes(): Promise<NodeInfo[] | null> {
    // 兜底地址
    const fallbackURLs = this.getAllFallbackAddresses()

    // 合并兜底地址到 navURLs（按 url 去重）
    if (Array.isArray(fallbackURLs) && fallbackURLs.length > 0) {
      const existSet = new Set(this.navURLs.map((n) => n.url))

      fallbackURLs.forEach((item) => {
        if (!existSet.has(item.url)) {
          this.navURLs.push(item)
          existSet.add(item.url)
        }
      })
    }

    // 仍无可用节点则返回
    if (!this.navURLs.length) {
      console.error("请先获取导航地址")

      return null
    }

    this.webSocketRacingModule.setRegion(this.isInChina)

    const result = await this.webSocketRacingModule.detectAllWebSocketNodes(this.navURLs)

    // 找出延迟最小且成功的节点，赋值给 this.secondPhaseResult
    if (result && result.length > 0) {
      const successNodes = result.filter((node) => node.success)

      if (successNodes.length > 0) {
        // 按延迟从小到大排序，取第一个（延迟最小的）
        const fastestNode = successNodes.reduce((prev, current) => {
          return current.latency < prev.latency ? current : prev
        })

        this.secondPhaseResult = fastestNode
        console.log(`[IMNavigationService] 找到延迟最小的成功节点: ${fastestNode.url}, 延迟: ${fastestNode.latency}ms`)
      } else {
        console.log("[IMNavigationService] 没有找到成功的节点")
        this.secondPhaseResult = null
      }
    }

    return result
  }

  /**
   * 第三部分：基于第二部分结果进行HTTP和WebSocket竞速，包含网络质量检测
   * @returns 竞速结果
   */
  public async executeThirdPhase(): Promise<{
    message: string
    status: boolean
    errorCode: string
    networkQuality?: {
      httpQuality: number
      websocketQuality: number
      overallQuality: number
    }
  }> {
    console.log("[IMNavigationService] 开始第三部分：HTTP和WebSocket竞速", this.secondPhaseResult)

    if (!this.secondPhaseResult?.success || !this.secondPhaseResult.data) {
      return {
        message: "第二部分结果无效，无法进行第三部分竞速",
        status: false,
        errorCode: "INVALID_SECOND_PHASE_RESULT",
      }
    }

    try {
      // 并行执行HTTP和WebSocket竞速
      const [httpResult, websocketResult] = await Promise.allSettled([
        this.nodeSelectionModule.raceHttpNodes(this.secondPhaseResult.data.http),
        this.nodeSelectionModule.raceWebSocketNodes(this.secondPhaseResult.data.websocket),
      ])

      console.log("[IMNavigationService] 第三部分竞速结果:", {
        httpResult: httpResult.status === "fulfilled" ? httpResult.value : null,
        websocketResult: websocketResult.status === "fulfilled" ? websocketResult.value : null,
      })

      const httpSuccess = httpResult.status === "fulfilled" && httpResult.value.success
      const websocketSuccess = websocketResult.status === "fulfilled" && websocketResult.value.success

      // 基础网络质量评估（快速计算，不阻塞）
      const basicNetworkQuality = this.assessNetworkQuality(
        httpSuccess ? httpResult.value : null,
        websocketSuccess ? websocketResult.value : null,
      )

      console.log("[IMNavigationService] 基础网络质量评估:", basicNetworkQuality)

      if (httpSuccess && websocketSuccess) {
        await this.saveFinalResult(httpResult.value.config, websocketResult.value.url)

        return {
          message: "加入服务器成功",
          status: true,
          errorCode: "",
          networkQuality: basicNetworkQuality,
        }
      } else {
        return {
          message: "HTTP或WebSocket竞速失败",
          status: false,
          errorCode: "20",
          networkQuality: basicNetworkQuality,
        }
      }
    } catch (error) {
      console.error("[IMNavigationService] 第三部分执行异常:", error)

      return {
        message: "第三部分执行异常",
        status: false,
        errorCode: "20",
      }
    }
  }

  // 第三部分 测试链接所有服务节点
  public async testAllIMServiceNodes(): Promise<Array<{
    success: boolean
    url: string
    latency?: number
    error?: string
  }> | null> {
    if (!this.secondPhaseResult?.success || !this.secondPhaseResult.data) {
      console.log("[IMNavigationService] 第二部分结果无效，无法测试所有服务节点")

      return null
    }

    try {
      // 并行执行HTTP和WebSocket测试
      const [httpResults, websocketResults] = await Promise.allSettled([
        this.nodeSelectionModule.testAllHttpNodes(this.secondPhaseResult.data.http),
        this.nodeSelectionModule.testAllWebSocketNodes(this.secondPhaseResult.data.websocket),
      ])

      console.log("[IMNavigationService] testAllIMServiceNodes - HTTP测试结果:", httpResults)
      console.log("[IMNavigationService] testAllIMServiceNodes - WebSocket测试结果:", websocketResults)

      // 安全地获取结果，处理可能的 null 值
      const httpNodeResults = httpResults.status === "fulfilled" && httpResults.value ? httpResults.value : []
      const websocketNodeResults =
        websocketResults.status === "fulfilled" && websocketResults.value ? websocketResults.value : []

      // 合并结果
      const allResults = [...httpNodeResults, ...websocketNodeResults]

      console.log(
        `[IMNavigationService] 测试完成，共测试 ${allResults.length} 个节点 (HTTP: ${httpNodeResults.length}, WebSocket: ${websocketNodeResults.length})`,
      )

      // 如果两个都失败了，返回 null
      if (allResults.length === 0) {
        console.log("[IMNavigationService] 所有节点测试失败，没有可用结果")

        return null
      }

      // 筛选出延迟最小且成功的节点, httpNode 和 websocketNode
      // 筛选成功的HTTP节点
      const successHttpNodes = httpNodeResults.filter((node) => node.success)
      // 筛选成功的WebSocket节点
      const successWebsocketNodes = websocketNodeResults.filter((node) => node.success)

      // 找出延迟最小的HTTP节点
      let fastestHttpNode = null

      if (successHttpNodes.length > 0) {
        fastestHttpNode = successHttpNodes.reduce((prev, current) => {
          return (current.latency ?? Infinity) < (prev.latency ?? Infinity) ? current : prev
        })
      }

      // 找出延迟最小的WebSocket节点
      let fastestWebsocketNode = null

      if (successWebsocketNodes.length > 0) {
        fastestWebsocketNode = successWebsocketNodes.reduce((prev, current) => {
          return (current.latency ?? Infinity) < (prev.latency ?? Infinity) ? current : prev
        })
      }

      // 输出到控制台
      console.log("[IMNavigationService] ========== 延迟最小的成功节点 ==========")
      console.log("[IMNavigationService] 最快的HTTP节点:", fastestHttpNode)
      console.log("[IMNavigationService] 最快的WebSocket节点:", fastestWebsocketNode)
      console.log("[IMNavigationService] =============================================")

      const networkConfig = Storage.get(OssStorage.HTTP_NETWORK)

      // 存在配置,则是登陆后
      if (networkConfig) {
        if (
          fastestHttpNode &&
          fastestWebsocketNode &&
          fastestHttpNode.success &&
          fastestWebsocketNode.success &&
          fastestHttpNode.config &&
          fastestWebsocketNode.url
        ) {
          if (networkConfig.tcp !== fastestWebsocketNode.url || networkConfig.http !== fastestHttpNode.config.http) {
            // 检测到 和现在链接到的节点不一致 则保存
            this.saveFinalResult(fastestHttpNode.config, fastestWebsocketNode.url)
          }
        }
      }

      return allResults
    } catch (e) {
      console.error("[IMNavigationService] 测试所有服务节点执行异常:", e)

      return null
    }
  }

  /**
   * 启动异步网络质量检测（不阻塞主流程）
   * @param httpResult HTTP竞速结果
   * @param websocketResult WebSocket竞速结果
   */
  private startAsyncNetworkQualityAssessment(httpResult: any, websocketResult: any): void {
    // 更新状态
    this.asyncNetworkQualityStatus = {
      isRunning: true,
      startTime: Date.now(),
      results: null,
    }

    // 异步执行详细网络质量检测，不等待结果
    this.performAsyncNetworkQualityAssessment(httpResult, websocketResult).catch((error) => {
      console.warn("[IMNavigationService] 异步网络质量检测失败:", error)
      this.asyncNetworkQualityStatus.isRunning = false
    })
  }

  /**
   * 执行异步网络质量评估
   * @param httpResult HTTP竞速结果
   * @param websocketResult WebSocket竞速结果
   */
  private async performAsyncNetworkQualityAssessment(httpResult: any, websocketResult: any): Promise<void> {
    try {
      console.log("[IMNavigationService] 开始异步网络质量检测")

      // 基础质量评估
      const httpQuality = httpResult ? this.calculateQualityScore(httpResult.latency) : 0
      const websocketQuality = websocketResult ? this.calculateQualityScore(websocketResult.latency) : 0
      const overallQuality = (httpQuality + websocketQuality) / 2

      console.log("[IMNavigationService] 基础网络质量:", {
        httpQuality,
        websocketQuality,
        overallQuality,
      })

      // 如果网络质量较差，进行详细检测
      let detailedAssessment = null

      if (overallQuality < 70 && this.secondPhaseResult?.data) {
        console.log("[IMNavigationService] 网络质量较差，开始详细网络质量检测")

        // 选择几个代表性的节点进行详细检测
        const testUrls = this.selectTestUrls()

        if (testUrls.length > 0) {
          detailedAssessment = await this.nodeSelectionModule.batchNetworkQualityTest(testUrls, 3000)
          console.log("[IMNavigationService] 详细网络质量检测完成:", detailedAssessment)

          // 可以在这里添加网络质量结果的处理逻辑
          // 比如发送到监控系统、更新缓存等
          this.handleNetworkQualityResults(detailedAssessment)
        }
      } else {
        console.log("[IMNavigationService] 网络质量良好，跳过详细检测")
      }

      // 更新状态为完成
      this.asyncNetworkQualityStatus = {
        isRunning: false,
        startTime: this.asyncNetworkQualityStatus.startTime,
        results: detailedAssessment || { message: "网络质量良好，无需详细检测" },
      }

      console.log("[IMNavigationService] 异步网络质量检测完成")
    } catch (error) {
      console.error("[IMNavigationService] 异步网络质量检测异常:", error)

      // 更新状态为失败
      this.asyncNetworkQualityStatus = {
        isRunning: false,
        startTime: this.asyncNetworkQualityStatus.startTime,
        results: { error: error instanceof Error ? error.message : "检测异常" },
      }
    }
  }

  /**
   * 处理网络质量检测结果
   * @param detailedAssessment 详细网络质量检测结果
   */
  private handleNetworkQualityResults(detailedAssessment: Map<string, any>): void {
    try {
      console.log("[IMNavigationService] 处理网络质量检测结果")

      // 分析网络质量结果
      const allResults = Array.from(detailedAssessment.values())
      const avgQualityScore = allResults.reduce((sum, r) => sum + r.qualityScore, 0) / allResults.length

      console.log("[IMNavigationService] 网络质量分析:", {
        平均质量分数: avgQualityScore,
        检测节点数量: allResults.length,
        质量分布: this.analyzeQualityDistribution(allResults),
      })

      // 可以在这里添加更多处理逻辑
      // 比如：
      // 1. 发送到监控系统
      // 2. 更新本地缓存
      // 3. 触发网络优化建议
      // 4. 记录到日志系统
    } catch (error) {
      console.error("[IMNavigationService] 处理网络质量结果异常:", error)
    }
  }

  /**
   * 分析网络质量分布
   * @param results 网络质量结果列表
   * @returns 质量分布统计
   */
  private analyzeQualityDistribution(results: any[]): Record<string, number> {
    const distribution: Record<string, number> = {}

    results.forEach((result) => {
      const level = result.qualityLevel
      distribution[level] = (distribution[level] || 0) + 1
    })

    return distribution
  }

  /**
   * 获取异步网络质量检测状态
   * @returns 检测状态信息
   */
  public getAsyncNetworkQualityStatus(): {
    isRunning: boolean
    startTime: number | null
    duration: number | null
    results: any | null
  } {
    const duration = this.asyncNetworkQualityStatus.startTime
      ? Date.now() - this.asyncNetworkQualityStatus.startTime
      : null

    return {
      isRunning: this.asyncNetworkQualityStatus.isRunning,
      startTime: this.asyncNetworkQualityStatus.startTime,
      duration,
      results: this.asyncNetworkQualityStatus.results,
    }
  }

  /**
   * 等待异步网络质量检测完成
   * @param timeout 超时时间(ms)，默认10秒
   * @returns 检测结果
   */
  public async waitForAsyncNetworkQualityAssessment(timeout = 10000): Promise<any> {
    const startTime = Date.now()

    return new Promise((resolve, reject) => {
      const checkStatus = () => {
        if (!this.asyncNetworkQualityStatus.isRunning) {
          resolve(this.asyncNetworkQualityStatus.results)

          return
        }

        if (Date.now() - startTime > timeout) {
          reject(new Error("等待异步网络质量检测超时"))

          return
        }

        // 每100ms检查一次状态
        setTimeout(checkStatus, 100)
      }

      checkStatus()
    })
  }

  /**
   * 手动触发网络质量检测
   * @param testUrls 测试URL列表（可选）
   * @returns 检测结果
   */
  public async triggerNetworkQualityAssessment(testUrls?: string[]): Promise<any> {
    console.log("[IMNavigationService] 手动触发网络质量检测")

    if (testUrls && testUrls.length > 0) {
      // 使用指定的URL进行检测
      return await this.nodeSelectionModule.batchNetworkQualityTest(testUrls, 5000)
    } else if (this.secondPhaseResult?.data) {
      // 使用第二部分结果中的节点进行检测
      const urls = this.selectTestUrls()

      if (urls.length > 0) {
        return await this.nodeSelectionModule.batchNetworkQualityTest(urls, 5000)
      } else {
        throw new Error("没有可用的测试节点")
      }
    } else {
      throw new Error("没有可用的第二部分结果或测试URL")
    }
  }

  /**
   * 获取第二部分结果
   * @returns 第二部分结果
   */
  public getSecondPhaseResult(): NodeInfo | null {
    return this.secondPhaseResult
  }

  /**
   * 获取测试URL列表（已去重）
   * @returns 测试URL列表
   */
  public getTestUrls(): string[] {
    return this.selectTestUrls()
  }

  /**
   * 重新执行第三部分逻辑（使用缓存的第二部分结果）
   * 适用于网络出现问题需要重新选择节点的场景
   * @returns 导航结果
   */
  public async reExecuteThirdPhase(): Promise<NavigationResult> {
    console.log("[IMNavigationService] 重新执行第三部分逻辑")

    // 检查是否有缓存的第二部分结果
    if (!this.secondPhaseResult?.success || !this.secondPhaseResult.data) {
      console.error("[IMNavigationService] 没有可用的第二部分缓存结果")

      return {
        status: false,
        error: "没有可用的第二部分缓存结果，请先执行完整的导航流程",
      }
    }

    console.log("[IMNavigationService] 使用缓存的第二部分结果:", {
      url: this.secondPhaseResult.url,
      latency: this.secondPhaseResult.latency,
      httpGroups: this.secondPhaseResult.data.http?.length || 0,
      websocketGroups: this.secondPhaseResult.data.websocket?.length || 0,
    })

    try {
      // 直接执行第三部分逻辑
      const thirdPhaseResult = await this.executeThirdPhase()

      if (thirdPhaseResult.status) {
        console.log("[IMNavigationService] 重新执行第三部分成功")

        // 启动异步网络质量检测
        console.log("[IMNavigationService] 启动异步网络质量检测")
        this.startAsyncNetworkQualityAssessment(
          thirdPhaseResult.networkQuality ? { latency: thirdPhaseResult.networkQuality.httpQuality } : null,
          thirdPhaseResult.networkQuality ? { latency: thirdPhaseResult.networkQuality.websocketQuality } : null,
        )

        return {
          status: true,
          error: undefined,
        }
      } else {
        console.log("[IMNavigationService] 重新执行第三部分失败:", thirdPhaseResult.message)

        return {
          status: false,
          error: thirdPhaseResult.message,
        }
      }
    } catch (error) {
      console.error("[IMNavigationService] 重新执行第三部分异常:", error)

      return {
        status: false,
        error: error instanceof Error ? error.message : "重新执行第三部分异常",
      }
    }
  }

  /**
   * 检查是否有可用的第二部分缓存结果
   * @returns 是否有可用的缓存
   */
  public hasSecondPhaseCache(): boolean {
    return !!(this.secondPhaseResult?.success && this.secondPhaseResult.data)
  }

  /**
   * 获取第二部分缓存结果的摘要信息
   * @returns 缓存结果摘要
   */
  public getSecondPhaseCacheSummary(): {
    hasCache: boolean
    url?: string
    latency?: number
    httpGroups?: number
    websocketGroups?: number
    totalHttpNodes?: number
    totalWebsocketNodes?: number
  } {
    if (!this.hasSecondPhaseCache()) {
      return { hasCache: false }
    }

    const data = this.secondPhaseResult!.data!
    let totalHttpNodes = 0
    let totalWebsocketNodes = 0

    data.http?.forEach((group) => (totalHttpNodes += group.length))
    data.websocket?.forEach((group) => (totalWebsocketNodes += group.length))

    return {
      hasCache: true,
      url: this.secondPhaseResult!.url,
      latency: this.secondPhaseResult!.latency,
      httpGroups: data.http?.length || 0,
      websocketGroups: data.websocket?.length || 0,
      totalHttpNodes,
      totalWebsocketNodes,
    }
  }

  /**
   * 获取当前环境信息
   * @returns 环境信息
   */
  public getEnvironmentInfo(): {
    environment: NetworkEnvironment
    corporateAppId: string
    publishUrlOriginal: string
    sentryDsn: string
  } {
    return {
      environment: this.networkConfig.env,
      corporateAppId: this.corporateAppId,
      publishUrlOriginal: this.publishUrlOriginal,
      sentryDsn: this.sentryDsn,
    }
  }

  /**
   * 获取日志发布地址
   * @returns 日志发布地址
   */
  public getPublishUrl(): string {
    return this.publishUrlOriginal
  }

  /**
   * 获取Sentry DSN
   * @returns Sentry DSN
   */
  public getSentryDsn(): string {
    return this.sentryDsn
  }

  /**
   * 获取当前环境
   * @returns 当前环境
   */
  public getCurrentEnvironment(): NetworkEnvironment {
    return this.networkConfig.env
  }

  /**
   * 获取企业号
   * @returns 企业号
   */
  public getCorporateAppId(): string {
    return this.corporateAppId
  }

  /**
   * 获取完整的配置信息
   * @returns 完整配置信息
   */
  public getFullConfigInfo(): {
    environment: NetworkEnvironment
    corporateAppId: string
    publishUrlOriginal: string
    sentryDsn: string
    fallbackEndpoints: {
      domestic: string[]
      overseas: string[]
    }
    networkConfig: {
      env: NetworkEnvironment
      AES_AK: string
      AES_SK: string
    }
  } {
    return {
      environment: this.networkConfig.env,
      corporateAppId: this.corporateAppId,
      publishUrlOriginal: this.publishUrlOriginal,
      sentryDsn: this.sentryDsn,
      fallbackEndpoints: {
        domestic: this.fallbackEndpoints.domestic,
        overseas: this.fallbackEndpoints.overseas,
      },
      networkConfig: {
        env: this.networkConfig.env,
        AES_AK: this.networkConfig.AES_AK,
        AES_SK: this.networkConfig.AES_SK,
      },
    }
  }

  /**
   * 选择用于网络质量检测的测试URL
   * @returns 测试URL列表（已去重）
   */
  private selectTestUrls(): string[] {
    const testUrls: string[] = []
    const urlSet = new Set<string>() // 用于去重

    if (this.secondPhaseResult?.data) {
      // 从所有HTTP节点组中选择节点进行测试
      if (this.secondPhaseResult.data.http.length > 0) {
        this.secondPhaseResult.data.http.forEach((group, groupIndex) => {
          if (group && group.length > 0) {
            console.log(
              `[IMNavigationService] 选择第${groupIndex + 1}组HTTP节点进行网络质量检测，节点数量: ${group.length}`,
            )
            group.forEach((node) => {
              const cleanUrl = node.url.replace(/^https?:\/\//, "")

              if (!urlSet.has(cleanUrl)) {
                testUrls.push(cleanUrl)
                urlSet.add(cleanUrl)
              }
            })
          }
        })
      }

      // 从所有WebSocket节点组中选择节点进行测试
      if (this.secondPhaseResult.data.websocket.length > 0) {
        this.secondPhaseResult.data.websocket.forEach((group, groupIndex) => {
          if (group && group.length > 0) {
            console.log(
              `[IMNavigationService] 选择第${groupIndex + 1}组WebSocket节点进行网络质量检测，节点数量: ${group.length}`,
            )
            group.forEach((node) => {
              const wsUrl = `${node.ip}:${node.port}`

              if (!urlSet.has(wsUrl)) {
                testUrls.push(wsUrl)
                urlSet.add(wsUrl)
              }
            })
          }
        })
      }
    }

    console.log(`[IMNavigationService] 总共选择了 ${testUrls.length} 个唯一节点进行网络质量检测`)

    return testUrls
  }

  /**
   * 评估网络质量（保留原有方法作为备用）
   * @param httpResult HTTP竞速结果
   * @param websocketResult WebSocket竞速结果
   * @returns 网络质量评估结果
   */
  private assessNetworkQuality(
    httpResult: any,
    websocketResult: any,
  ): {
    httpQuality: number
    websocketQuality: number
    overallQuality: number
  } {
    const httpQuality = httpResult ? this.calculateQualityScore(httpResult.latency) : 0
    const websocketQuality = websocketResult ? this.calculateQualityScore(websocketResult.latency) : 0
    const overallQuality = (httpQuality + websocketQuality) / 2

    return {
      httpQuality,
      websocketQuality,
      overallQuality,
    }
  }

  /**
   * 根据延迟计算质量分数 (0-100)
   * @param latency 延迟时间(ms)
   * @returns 质量分数
   */
  private calculateQualityScore(latency: number): number {
    if (latency <= 100) return 100

    if (latency <= 300) return 90

    if (latency <= 500) return 80

    if (latency <= 1000) return 70

    if (latency <= 2000) return 50

    if (latency <= 5000) return 30

    return 10
  }

  /**
   * 完整的导航流程
   * @param domain 要解析的域名
   * @param nodes 节点列表（可选，如果不提供则使用配置中的兜底地址）
   * @returns 导航结果
   */
  public async navigate(): Promise<NavigationResult> {
    try {
      console.log(`[IMNavigationService] 开始IM导航流程，域名: `)

      // 查询是否在国内
      this.isInChina = await this.getIpIsInner()

      // 第一部分：获取HTTP DNS
      const dnsResult = await this.getHttpDNS()
      console.log(`[HttpDNSModule]  DNS解析 结果`, dnsResult)

      let testNodes = [...dnsResult.navList]
      let usedFallbackInFirstPhase = false // 标记第一部分是否使用了兜底地址

      if (!testNodes.length) {
        // YY - DNS解析失败，使用兜底地址
        this.navURLErrorCode = "00"
        testNodes = await this.getFallbackResponse()
        usedFallbackInFirstPhase = true
        console.log("[IMNavigationService] 第一部分DNS解析失败，已使用兜底地址")
      } else {
        // Y - DNS解析成功
        this.navURLErrorCode = dnsResult.DNSResultCode.toString()
        console.log("[IMNavigationService] 第一部分DNS解析成功，使用DNS解析结果")
      }

      // 第二部分：WebSocket竞速
      // 设置地区信息到WebSocket竞速模块
      let bestNode = await this.racingWebSocketNodes(testNodes)
      console.log("=>(IMNavigationService.ts:768) bestNode", bestNode)

      // 如果第二部分WebSocket竞速全部失败，根据第一部分是否使用兜底地址决定是否再次使用兜底地址
      if (!bestNode || (!bestNode.success && !bestNode.errorData)) {
        if (usedFallbackInFirstPhase) {
          // 第一部分已经使用了兜底地址，不再重复使用
          console.log("[IMNavigationService] 第二部分WebSocket竞速失败，但第一部分已使用兜底地址，跳过兜底地址重试")
        } else {
          // 第一部分未使用兜底地址，可以使用兜底地址重试
          console.log("[IMNavigationService] 第二部分WebSocket竞速失败，使用兜底地址重新进行WebSocket竞速")
          const fallbackNodes = await this.getFallbackResponse()
          console.log("[IMNavigationService] 兜底地址节点:", fallbackNodes)

          if (fallbackNodes.length > 0) {
            console.log("[IMNavigationService] 开始使用兜底地址进行WebSocket竞速")
            // 确保兜底地址重试时也使用正确的地区信息
            this.webSocketRacingModule.setRegion(this.isInChina)
            const fallbackResult = await this.racingWebSocketNodes(fallbackNodes)
            console.log("[IMNavigationService] 兜底地址WebSocket竞速结果:", fallbackResult)

            if (fallbackResult?.success) {
              // 兜底地址竞速成功
              bestNode = fallbackResult
              this.navURLErrorCode = "00" // 使用兜底地址成功
              console.log("[IMNavigationService] 兜底地址WebSocket竞速成功")
            } else {
              // 兜底地址竞速也失败了
              console.log("[IMNavigationService] 兜底地址WebSocket竞速也失败")

              if (fallbackResult?.errorData) {
                bestNode = fallbackResult
              }
              // 保持原有的 bestNode 或设置为 null，后续会在错误处理中统一处理
            }
          } else {
            console.log("[IMNavigationService] 没有可用的兜底地址")
          }
        }
      }

      // 第三部分：基于第二部分结果进行HTTP和WebSocket竞速
      if (bestNode?.success && bestNode.data) {
        if (bestNode.resultNavCode) {
          this.navURLErrorCode = this.navURLErrorCode + bestNode.resultNavCode.toString()
        }

        const thirdPhaseResult = await this.executeThirdPhase()

        if (thirdPhaseResult.status) {
          // 构造完整的NavigationResult
          const navigationResult: NavigationResult = {
            status: true,
            error: undefined,
          }

          // 第三部分完成后，启动异步网络质量检测（不阻塞返回）
          console.log("[IMNavigationService] 第三部分完成，启动异步网络质量检测")
          this.startAsyncNetworkQualityAssessment(
            thirdPhaseResult.networkQuality ? { latency: thirdPhaseResult.networkQuality.httpQuality } : null,
            thirdPhaseResult.networkQuality ? { latency: thirdPhaseResult.networkQuality.websocketQuality } : null,
          )

          return navigationResult
        } else {
          console.log("[IMNavigationService] 第三部分失败:", thirdPhaseResult.message)
          // 可以在这里添加降级处理逻辑

          return {
            status: false,
            errorCode: this.navURLErrorCode + thirdPhaseResult.errorCode,
            message: "获取企业号配置失败",
            error: "导航失败",
          }
        }
      } else if (!bestNode) {
        // 为null ,没有返回任何数据,标识 此组就没链接
        const errorMessage = usedFallbackInFirstPhase ? "服务器连接失败" : "服务器连接失败"

        return {
          status: false,
          errorCode: this.navURLErrorCode + "000",
          message: errorMessage,
          error: "导航失败",
        }
      } else if (!bestNode.success && bestNode.errorData) {
        const logMessage = usedFallbackInFirstPhase
          ? "[IMNavigationService] 第二部分WebSocket竞速失败（第一部分已使用兜底地址），无法进行第三部分"
          : "[IMNavigationService] 第二部分WebSocket竞速失败（包括兜底地址重试），无法进行第三部分"
        console.log(logMessage, bestNode)
        const { message, errorCode, resultNavCode } = bestNode.errorData

        return {
          status: false,
          errorCode: this.navURLErrorCode + resultNavCode + errorCode,
          message: message,
          error: "导航失败",
        }
      }

      console.log("[IMNavigationService] IM导航流程完成")

      return {
        status: false,
        error: "导航流程失败",
      }
    } catch (error) {
      console.error("[IMNavigationService] IM导航流程异常:", error)

      return {
        status: false,
        error: error instanceof Error ? error.message : "导航异常",
      }
    }
  }

  /*
   *  保存最终结果
   * */
  public async saveFinalResult(httpResult: any, websocketResult: string) {
    console.log(`[IMNavigationService] 保存导航结果: `, { httpResult, websocketResult })

    // 清空本地导航配置
    await this.clearLocalNavigationConfig(this.corporateAppId)

    const connectConfig = { ...httpResult, tcp: websocketResult }
    Storage.set(OssStorage.HTTP_NETWORK, connectConfig)
    Storage.set(OssStorage.CORPORATE_NUMBER, this.corporateAppId)
    customDispatchEvent(customEvents.UPDATE_HTTP)
    this.syncGetIMNetwork(connectConfig)
  }

  // 成功后将结果同步到本地
  public async syncGetIMNetwork(connectConfig: any): Promise<any> {
    //
    await upsertOneSystemConfig({
      loginNetwork: this.corporateAppId,
      configOption: SystemConfigEnum.FORWARD_INFO_TIME,
      configVal: Date.now().toString(),
    })
    await upsertOneSystemConfig({
      loginNetwork: this.corporateAppId,
      configOption: SystemConfigEnum.HTTP_NETWORK_NODE,
      configVal: JSON.stringify(connectConfig),
    })
    const packageVersion = getFullAppVersion()
    await upsertOneSystemConfig({
      loginNetwork: this.corporateAppId,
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

  /**
   * 清空本地导航配置
   * @param serviceId 服务ID（企业号）
   */
  public async clearLocalNavigationConfig(serviceId: string): Promise<void> {
    if (!serviceId) {
      console.log("[IMNavigationService] serviceId is null")

      return
    }

    console.log(`[IMNavigationService] 清空本地导航配置: ${serviceId}`)

    try {
      // 清空转发信息时间
      await upsertOneSystemConfig({
        loginNetwork: serviceId,
        configOption: SystemConfigEnum.FORWARD_INFO_TIME,
        configVal: "",
      })

      // 清空HTTP网络节点配置
      await upsertOneSystemConfig({
        loginNetwork: serviceId,
        configOption: SystemConfigEnum.HTTP_NETWORK_NODE,
        configVal: "",
      })

      // 清空应用版本配置
      await upsertOneSystemConfig({
        loginNetwork: serviceId,
        configOption: SystemConfigEnum.APP_VERSION,
        configVal: "",
      })

      console.log(`[IMNavigationService] 本地导航配置清空完成: ${serviceId}`)
    } catch (error) {
      console.error(`[IMNavigationService] 清空本地导航配置失败: ${serviceId}`, error)
      throw error
    }
  }

  /**
   * 获取兜底IP地址
   * @returns 兜底IP地址
   */
  private async getFallbackIP(environment: NetworkEnvironment) {
    try {
      const result = await getCachedNetworkConfigByEnvironment(environment)

      if (result?.fallbackEndpoints) {
        this.fallbackEndpoints = {
          domestic: result.fallbackEndpoints.domestic,
          overseas: result.fallbackEndpoints.overseas,
        }
        this.publishUrlOriginal = result.publishUrlOriginal
        this.sentryDsn = result.sentryDsn
      }
    } catch (error: any) {
      console.error(`获取兜底IP地址失败: ${error.message}`)
    }
  }

  /*
   * 使用解析使用兜底地址
   * */
  private async getFallbackResponse(): Promise<NavURLItem[]> {
    // 需要区分国内国外
    console.log(`开始 使用 兜底地址`)

    const urlList: NavURLItem[] = []

    const domesticIpList = this.fallbackEndpoints.domestic || this.networkConfig.fallbackEndpoints.domestic
    const overseasIpList = this.fallbackEndpoints.overseas || this.networkConfig.fallbackEndpoints.overseas

    try {
      const res = await ossClient.ossService.getIpIsInner()

      if (res?.ipinfo?.cnip) {
        // 国内
        domesticIpList.forEach((ip, index) => {
          urlList.push({
            NDSCode: 0,
            navCode: index + 1,
            url: ip,
          })
        })
      } else {
        // 国外
        overseasIpList.forEach((ip, index) => {
          urlList.push({
            NDSCode: 0,
            navCode: index + 1,
            url: ip,
          })
        })
      }
    } catch (e) {
      const ipList = new Set([...domesticIpList, ...overseasIpList])

      Array.from(ipList).forEach((ip, index) => {
        urlList.push({
          NDSCode: 0,
          navCode: index + 1,
          url: ip,
        })
      })
    }

    return urlList
  }

  /**
   * 获取所有兜底地址（国内 + 国外），并去重
   * 参考 getFallbackResponse 的返回结构，统一返回 NavURLItem[]
   */
  public getAllFallbackAddresses(): NavURLItem[] {
    const domesticIpList = this.fallbackEndpoints.domestic || this.networkConfig.fallbackEndpoints.domestic
    const overseasIpList = this.fallbackEndpoints.overseas || this.networkConfig.fallbackEndpoints.overseas

    // 合并并去重
    const uniqueList = Array.from(new Set([...(domesticIpList || []), ...(overseasIpList || [])])).filter(Boolean)

    const urlList: NavURLItem[] = uniqueList.map((ip, index) => ({
      NDSCode: 0,
      navCode: index + 1,
      url: ip as string,
      isFallback: true,
    }))

    return urlList
  }

  // 查询当前ip 是否国内
  private async getIpIsInner(): Promise<boolean> {
    try {
      const res = await ossClient.ossService.getIpIsInner()

      return res?.ipinfo?.cnip
    } catch (e) {
      return false
    }
  }
}
