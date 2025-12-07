import { bizClient } from "~/services/java/clients"

import { NodeInfo } from "./WebSocketRacingModule"

/**
 * 节点选择策略枚举
 */
export enum SelectionStrategy {
  LATENCY_FIRST = "latency_first", // 延迟优先
  SUCCESS_FIRST = "success_first", // 成功率优先
  BALANCED = "balanced", // 平衡策略
  RANDOM = "random", // 随机选择
}

/**
 * 网络质量检测接口
 */
export interface NetworkQualityResult {
  latency: number
  jitter: number
  packetLoss: number
  bandwidth: number
  qualityScore: number
  qualityLevel: "excellent" | "good" | "fair" | "poor" | "very_poor"
  recommendations: string[]
}

/**
 * 节点选择配置接口
 */
export interface SelectionConfig {
  strategy: SelectionStrategy
  maxRetries: number
  fallbackEnabled: boolean
  latencyThreshold: number
}

/**
 * 节点选择结果接口
 */
export interface SelectionResult {
  bestNode: NodeInfo
  selectedNodes: NodeInfo[]
  statistics: {
    total: number
    successful: number
    failed: number
    averageLatency: number
  }
}

/**
 * 节点选择模块
 * 负责根据不同的策略选择最优节点
 */
export class NodeSelectionModule {
  private config: SelectionConfig

  constructor() {
    this.config = {
      strategy: SelectionStrategy.LATENCY_FIRST,
      maxRetries: 3,
      fallbackEnabled: true,
      latencyThreshold: 1000,
    }
  }

  /**
   * 根据节点信息选择最优节点
   * @param nodeInfos 节点信息列表
   * @returns 选择结果
   */
  public async selectBestNode(nodeInfos: NodeInfo): Promise<SelectionResult> {
    console.log(`[NodeSelectionModule] 开始选择最优节点`, nodeInfos)

    if (nodeInfos.data?.http.length === 0 || nodeInfos.data?.websocket.length === 0) {
      return this.createEmptyResult("没有可用节点")
    }

    // 这里可以添加更多的选择逻辑
    return this.createEmptyResult("选择逻辑待实现")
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

  /**
   * HTTP竞速获取企业号配置
   * @param httpNodes HTTP节点列表（按权重分组）
   * @returns 最快的HTTP节点配置
   */
  async raceHttpNodes(httpNodes: Array<{ url: string; ip: string; port: number; weight: number }[]>): Promise<{
    config: any
    url: string
    latency: number
    success: boolean
    error?: string
  }> {
    console.log(`[NodeSelectionModule] 开始HTTP竞速，分组数量: ${httpNodes.length}`)

    if (!httpNodes.length) {
      return {
        config: null,
        url: "",
        latency: -1,
        success: false,
        error: "没有可用的HTTP节点",
      }
    }

    // 按组顺序进行竞速，如果当前组有成功的就直接返回
    for (const [groupIndex, nodeGroup] of httpNodes.entries()) {
      console.log(`[NodeSelectionModule] 开始第${groupIndex + 1}组HTTP竞速，节点数量: ${nodeGroup.length}`)

      // 并发测试当前组的所有节点，但只等待第一个成功的
      const promises = nodeGroup.map(async (node) => {
        const startTime = Date.now()
        const httpUrl = node.url

        try {
          const config = await this.getSystemConfigV2(httpUrl)
          const latency = Date.now() - startTime

          return {
            config,
            url: httpUrl,
            latency,
            success: true,
          }
        } catch (error) {
          const latency = Date.now() - startTime

          return Promise.reject({
            config: null,
            url: httpUrl,
            latency,
            success: false,
            error: error instanceof Error ? error.message : "HTTP请求失败",
          })
        }
      })

      // 使用 Promise.any 等待第一个成功的节点
      try {
        const firstResult = await Promise.any(promises)

        console.log(
          `[NodeSelectionModule] 第${groupIndex + 1}组HTTP竞速成功，第一个成功节点: ${firstResult.url}, 延迟: ${
            firstResult.latency
          }ms`,
        )

        return firstResult
      } catch (error) {
        console.log(`[NodeSelectionModule] 第${groupIndex + 1}组HTTP竞速全部失败`)
      }

      console.log(`[NodeSelectionModule] 第${groupIndex + 1}组HTTP竞速全部失败，继续下一组`)
    }

    // 所有组都失败了
    console.log(`[NodeSelectionModule] 所有HTTP节点组都失败`)

    return {
      config: null,
      url: "",
      latency: -1,
      success: false,
      error: "所有HTTP节点组都失败",
    }
  }

  /**
   * 并发测试所有HTTP节点并返回所有结果
   * @param httpNodes HTTP节点列表（按权重分组）
   * @returns 所有HTTP节点的测试结果
   */
  async testAllHttpNodes(httpNodes: Array<{ url: string; ip: string; port: number; weight: number }[]>): Promise<
    Array<{
      config: any
      url: string
      latency: number
      success: boolean
      error?: string
    }>
  > {
    console.log(`[NodeSelectionModule] 开始测试所有HTTP节点，分组数量: ${httpNodes.length}`)

    if (!httpNodes.length) {
      return []
    }

    // 拉平所有分组的节点
    const flattenedNodes = httpNodes.flat()
    console.log(`[NodeSelectionModule] 拉平后节点总数: ${flattenedNodes.length}`)

    // 并发测试所有节点
    const promises = flattenedNodes.map(async (node) => {
      const startTime = Date.now()
      const httpUrl = node.url

      try {
        const config = await this.getSystemConfigV2(httpUrl)
        const latency = Date.now() - startTime

        return {
          config,
          url: httpUrl,
          latency,
          success: true,
        }
      } catch (error) {
        const latency = Date.now() - startTime

        // "timeout of 3000ms exceeded"
        return {
          config: null,
          url: httpUrl,
          latency,
          success: false,
          isTimeout: error instanceof Error ? error.message.includes("timeout") : "HTTP请求失败",
          error: error instanceof Error ? error.message : "HTTP请求失败",
        }
      }
    })

    // 等待所有请求完成
    const results = await Promise.allSettled(promises)

    // 处理结果，将所有结果（成功和失败）都返回
    const allResults = results.map((result) => {
      if (result.status === "fulfilled") {
        return result.value
      } else {
        // 不应该走到这里，因为我们已经在内部catch了错误
        return {
          config: null,
          url: "",
          latency: -1,
          success: false,
          error: "请求异常",
        }
      }
    })

    const successCount = allResults.filter((r) => r.success).length
    console.log(`[NodeSelectionModule] 所有HTTP节点测试完成，成功: ${successCount}/${allResults.length}`)

    return allResults
  }

  /**
   * WebSocket ping竞速选择最快地址
   * @param websocketNodes WebSocket节点列表（按权重分组）
   * @returns 最快的WebSocket节点
   */
  async raceWebSocketNodes(
    websocketNodes: Array<{ url: string; ip: string; port: number; weight: number }[]>,
  ): Promise<{
    url: string
    latency: number
    success: boolean
    error?: string
  }> {
    console.log(`[NodeSelectionModule] 开始WebSocket ping竞速，分组数量: ${websocketNodes.length}`)

    if (!websocketNodes.length) {
      return {
        url: "",
        latency: -1,
        success: false,
        error: "没有可用的WebSocket节点",
      }
    }

    // 按组顺序进行竞速，如果当前组有成功的就直接返回
    for (const [groupIndex, nodeGroup] of websocketNodes.entries()) {
      console.log(`[NodeSelectionModule] 开始第${groupIndex + 1}组WebSocket ping竞速，节点数量: ${nodeGroup.length}`)

      // 并发测试当前组的所有节点，使用 Promise.any 等待第一个成功的
      const promises = nodeGroup.map(async (node) => {
        const startTime = Date.now()
        const wsUrl = `wss://${node.ip}:${node.port}/ws`
        // const wsUrl = `wss://${socketUrl}/ws`
        try {
          const latency = await this.pingWebSocket(wsUrl)

          return {
            url: wsUrl,
            latency,
            success: true,
          }
        } catch (error) {
          const latency = Date.now() - startTime

          return Promise.reject({
            url: wsUrl,
            latency,
            success: false,
            error: error instanceof Error ? error.message : "WebSocket ping失败",
          })
        }
      })

      // 使用 Promise.any 等待第一个成功的节点
      try {
        const firstResult = await Promise.any(promises)

        console.log(
          `[NodeSelectionModule] 第${groupIndex + 1}组WebSocket ping竞速成功，第一个成功节点: ${
            firstResult.url
          }, 延迟: ${firstResult.latency}ms`,
        )

        return firstResult
      } catch (error) {
        console.log(`[NodeSelectionModule] 第${groupIndex + 1}组WebSocket ping竞速全部失败`)
      }

      console.log(`[NodeSelectionModule] 第${groupIndex + 1}组WebSocket ping竞速全部失败，继续下一组`)
    }

    // 所有组都失败了
    console.log(`[NodeSelectionModule] 所有WebSocket节点组都失败`)

    return {
      url: "",
      latency: -1,
      success: false,
      error: "所有WebSocket节点组都失败",
    }
  }

  /**
   * 并发测试所有WebSocket节点并返回所有结果
   * @param websocketNodes WebSocket节点列表（按权重分组）
   * @returns 所有WebSocket节点的测试结果
   */
  async testAllWebSocketNodes(
    websocketNodes: Array<{ url: string; ip: string; port: number; weight: number }[]>,
  ): Promise<
    Array<{
      url: string
      latency: number
      success: boolean
      error?: string
    }>
  > {
    console.log(`[NodeSelectionModule] 开始测试所有WebSocket节点，分组数量: ${websocketNodes.length}`)

    if (!websocketNodes.length) {
      return []
    }

    // 拉平所有分组的节点
    const flattenedNodes = websocketNodes.flat()
    console.log(`[NodeSelectionModule] 拉平后WebSocket节点总数: ${flattenedNodes.length}`)

    // 并发测试所有节点
    const promises = flattenedNodes.map(async (node) => {
      const startTime = Date.now()
      const wsUrl = `wss://${node.ip}:${node.port}/ws`

      try {
        const latency = await this.pingWebSocket(wsUrl)

        return {
          url: wsUrl,
          latency,
          success: true,
        }
      } catch (error: any) {
        const latency = Date.now() - startTime

        return {
          url: wsUrl,
          latency,
          success: false,
          isTimeout: error.isTimeout,
          error: error instanceof Error ? error.message : "WebSocket ping失败",
        }
      }
    })

    // 等待所有请求完成
    const results = await Promise.allSettled(promises)

    // 处理结果，将所有结果（成功和失败）都返回
    const allResults = results.map((result) => {
      if (result.status === "fulfilled") {
        return result.value
      } else {
        // 不应该走到这里，因为我们已经在内部catch了错误
        return {
          url: "",
          latency: -1,
          success: false,
          error: "请求异常",
        }
      }
    })

    const successCount = allResults.filter((r) => r.success).length
    console.log(`[NodeSelectionModule] 所有WebSocket节点测试完成，成功: ${successCount}/${allResults.length}`)

    return allResults
  }

  /**
   * WebSocket ping测试
   * @param wsUrl WebSocket URL
   * @param timeout 超时时间(ms)，默认5000ms
   * @returns ping延迟
   */
  private async pingWebSocket(wsUrl: string, timeout = 5000): Promise<number> {
    return new Promise((resolve, reject) => {
      let timeoutId: number | null = null
      let isResolved = false // 防止重复 resolve/reject
      const startTime = Date.now()
      let ws: WebSocket | null = null

      const cleanup = () => {
        // 防止重复清理
        if (isResolved) return

        isResolved = true

        // 清理定时器
        if (timeoutId !== null) {
          clearTimeout(timeoutId)
          timeoutId = null
        }

        // 清理 WebSocket 连接
        if (ws) {
          // 移除所有事件监听器，防止内存泄漏
          ws.onopen = null
          ws.onerror = null
          ws.onclose = null
          ws.onmessage = null

          // 关闭连接
          try {
            if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
              ws.close(1000, "Ping test completed")
            }
          } catch (error) {
            // 忽略关闭时的错误
            console.warn(`[NodeSelectionModule] WebSocket关闭异常:`, error)
          }

          ws = null
        }
      }

      try {
        ws = new WebSocket(wsUrl)

        // 设置超时定时器
        timeoutId = window.setTimeout(() => {
          if (!isResolved) {
            cleanup()
            const error = new Error(`WebSocket ping超时 (${timeout}ms)`) as Error & {
              isTimeout: boolean
              timeout: number
            }
            error.isTimeout = true
            error.timeout = timeout
            reject(error)
          }
        }, timeout)

        // 连接成功
        ws.onopen = () => {
          if (!isResolved) {
            const latency = Date.now() - startTime
            cleanup()
            resolve(latency)
          }
        }

        // 连接错误
        ws.onerror = (event) => {
          if (!isResolved) {
            cleanup()
            const errorMsg = event instanceof ErrorEvent ? event.message : "未知错误"
            const error = new Error(`WebSocket连接错误: ${errorMsg}`) as Error & { isTimeout: boolean }
            error.isTimeout = false
            reject(error)
          }
        }

        // 连接关闭
        ws.onclose = (event) => {
          if (!isResolved) {
            cleanup()

            // 非正常关闭才认为是错误
            if (event.code !== 1000) {
              const reason = event.reason || "未知原因"
              const error = new Error(`WebSocket连接异常关闭 [${event.code}]: ${reason}`) as Error & {
                isTimeout: boolean
              }
              error.isTimeout = false
              reject(error)
            } else {
              // 正常关闭但还没 resolve，说明在 open 之前就关闭了
              const error = new Error("WebSocket在打开前就关闭了") as Error & { isTimeout: boolean }
              error.isTimeout = false
              reject(error)
            }
          }
        }
      } catch (error) {
        cleanup()
        const errorMsg = error instanceof Error ? error.message : "WebSocket创建失败"
        const err = new Error(`WebSocket初始化错误: ${errorMsg}`) as Error & { isTimeout: boolean }
        err.isTimeout = false
        reject(err)
      }
    })
  }

  /**
   * 根据策略选择节点
   * @param successfulNodes 成功的节点列表
   * @param allNodes 所有节点列表
   * @returns 选择的节点列表
   */
  private selectNodesByStrategy(successfulNodes: NodeInfo[], allNodes: NodeInfo[]): NodeInfo[] {
    switch (this.config.strategy) {
      case SelectionStrategy.LATENCY_FIRST:
        return this.selectByLatency(successfulNodes)

      case SelectionStrategy.SUCCESS_FIRST:
        return this.selectBySuccess(successfulNodes, allNodes)

      case SelectionStrategy.BALANCED:
        return this.selectByBalanced(successfulNodes)

      case SelectionStrategy.RANDOM:
        return this.selectByRandom(successfulNodes)

      default:
        return this.selectByLatency(successfulNodes)
    }
  }

  /**
   * 按延迟选择（延迟优先）
   * @param nodes 节点列表
   * @returns 排序后的节点列表
   */
  private selectByLatency(nodes: NodeInfo[]): NodeInfo[] {
    return [...nodes].sort((a, b) => a.latency - b.latency)
  }

  /**
   * 按成功率选择（成功率优先）
   * @param successfulNodes 成功的节点列表
   * @param allNodes 所有节点列表
   * @returns 排序后的节点列表
   */
  private selectBySuccess(successfulNodes: NodeInfo[], allNodes: NodeInfo[]): NodeInfo[] {
    // 计算每个节点的成功率（这里简化处理，实际可能需要历史数据）
    const nodesWithScore = successfulNodes.map((node) => ({
      ...node,
      score: this.calculateSuccessScore(node, allNodes),
    }))

    return nodesWithScore.sort((a, b) => b.score - a.score).map(({ score, ...node }) => node)
  }

  /**
   * 平衡策略选择
   * @param nodes 节点列表
   * @returns 排序后的节点列表
   */
  private selectByBalanced(nodes: NodeInfo[]): NodeInfo[] {
    return [...nodes].sort((a, b) => {
      // 平衡延迟和稳定性
      const scoreA = this.calculateBalancedScore(a)
      const scoreB = this.calculateBalancedScore(b)

      return scoreA - scoreB
    })
  }

  /**
   * 随机选择
   * @param nodes 节点列表
   * @returns 随机排序的节点列表
   */
  private selectByRandom(nodes: NodeInfo[]): NodeInfo[] {
    const shuffled = [...nodes]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }

    return shuffled
  }

  /**
   * 计算成功率分数
   * @param node 节点信息
   * @param allNodes 所有节点列表
   * @returns 分数
   */
  private calculateSuccessScore(node: NodeInfo, allNodes: NodeInfo[]): number {
    // 这里简化处理，实际可能需要历史数据
    // 基于延迟计算分数，延迟越低分数越高
    return 1000 / (node.latency + 1)
  }

  /**
   * 计算平衡分数
   * @param node 节点信息
   * @returns 分数
   */
  private calculateBalancedScore(node: NodeInfo): number {
    // 综合考虑延迟和稳定性
    const latencyScore = node.latency
    const stabilityScore = node.latency < this.config.latencyThreshold ? 0 : 100

    return latencyScore + stabilityScore
  }

  /**
   * 计算统计信息
   * @param nodeInfos 节点信息列表
   * @returns 统计信息
   */
  private calculateStatistics(nodeInfos: NodeInfo[]): {
    total: number
    successful: number
    failed: number
    averageLatency: number
  } {
    const successfulNodes = nodeInfos.filter((n) => n.success)
    const latencies = successfulNodes.map((n) => n.latency)

    return {
      total: nodeInfos.length,
      successful: successfulNodes.length,
      failed: nodeInfos.length - successfulNodes.length,
      averageLatency: latencies.length > 0 ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0,
    }
  }

  /**
   * 创建空结果
   * @param error 错误信息
   * @returns 空结果
   */
  private createEmptyResult(error: string): SelectionResult {
    const emptyNode: NodeInfo = {
      url: "",
      latency: -1,
      success: false,
      error,
    }

    return {
      bestNode: emptyNode,
      selectedNodes: [emptyNode],
      statistics: {
        total: 0,
        successful: 0,
        failed: 0,
        averageLatency: 0,
      },
    }
  }

  /**
   * 获取节点健康度评分
   * @param node 节点信息
   * @returns 健康度评分 (0-100)
   */
  public getNodeHealthScore(node: NodeInfo): number {
    if (!node.success) return 0

    // 基于延迟计算健康度
    if (node.latency <= 100) return 100

    if (node.latency <= 300) return 90

    if (node.latency <= 500) return 80

    if (node.latency <= 1000) return 70

    if (node.latency <= 2000) return 50

    if (node.latency <= 5000) return 30

    return 10
  }

  /**
   * 批量评估节点
   * @param nodeInfos 节点信息列表
   * @returns 带健康度评分的节点列表
   */
  public evaluateNodes(nodeInfos: NodeInfo[]): Array<NodeInfo & { healthScore: number }> {
    return nodeInfos.map((node) => ({
      ...node,
      healthScore: this.getNodeHealthScore(node),
    }))
  }

  /**
   * 获取推荐节点（基于健康度）
   * @param nodeInfos 节点信息列表
   * @param minHealthScore 最小健康度分数
   * @returns 推荐的节点列表
   */
  public getRecommendedNodes(nodeInfos: NodeInfo[], minHealthScore = 70): NodeInfo[] {
    const evaluatedNodes = this.evaluateNodes(nodeInfos)

    return evaluatedNodes
      .filter((node) => node.healthScore >= minHealthScore)
      .sort((a, b) => b.healthScore - a.healthScore)
      .map(({ healthScore, ...node }) => node)
  }

  /**
   * 执行网络质量检测
   * @param testUrl 测试URL
   * @param testDuration 测试持续时间(ms)
   * @returns 网络质量检测结果
   */
  public async performNetworkQualityTest(testUrl: string, testDuration = 5000): Promise<NetworkQualityResult> {
    console.log(`[NodeSelectionModule] 开始网络质量检测，测试URL: ${testUrl}`)

    const startTime = Date.now()
    const latencyTests: number[] = []
    const jitterTests: number[] = []
    let packetLoss = 0
    let totalTests = 0

    // 执行多次ping测试来评估网络质量
    const testInterval = 200 // 每200ms测试一次
    const maxTests = Math.floor(testDuration / testInterval)

    for (let i = 0; i < maxTests; i++) {
      try {
        const pingResult = await this.performPingTest(testUrl)
        latencyTests.push(pingResult.latency)

        if (i > 0) {
          const jitter = Math.abs(pingResult.latency - latencyTests[i - 1])
          jitterTests.push(jitter)
        }

        if (!pingResult.success) {
          packetLoss++
        }

        totalTests++

        // 等待下次测试
        if (i < maxTests - 1) {
          await new Promise((resolve) => setTimeout(resolve, testInterval))
        }
      } catch (error) {
        packetLoss++
        totalTests++
        console.warn(`[NodeSelectionModule] 网络质量测试第${i + 1}次失败:`, error)
      }
    }

    // 计算网络质量指标
    const avgLatency = latencyTests.length > 0 ? latencyTests.reduce((a, b) => a + b, 0) / latencyTests.length : -1
    const avgJitter = jitterTests.length > 0 ? jitterTests.reduce((a, b) => a + b, 0) / jitterTests.length : 0
    const packetLossRate = totalTests > 0 ? (packetLoss / totalTests) * 100 : 100

    // 估算带宽（基于延迟和丢包率）
    const estimatedBandwidth = this.estimateBandwidth(avgLatency, packetLossRate)

    // 计算综合质量分数
    const qualityScore = this.calculateNetworkQualityScore(avgLatency, avgJitter, packetLossRate, estimatedBandwidth)
    const qualityLevel = this.getQualityLevel(qualityScore)

    // 生成建议
    const recommendations = this.generateNetworkRecommendations(avgLatency, avgJitter, packetLossRate, qualityLevel)

    const result: NetworkQualityResult = {
      latency: Math.round(avgLatency),
      jitter: Math.round(avgJitter),
      packetLoss: Math.round(packetLossRate * 100) / 100,
      bandwidth: estimatedBandwidth,
      qualityScore,
      qualityLevel,
      recommendations,
    }

    console.log(`[NodeSelectionModule] 网络质量检测完成:`, result)

    return result
  }

  /**
   * 执行单次ping测试
   * @param testUrl 测试URL
   * @returns ping测试结果
   */
  private async performPingTest(testUrl: string): Promise<{ latency: number; success: boolean }> {
    const startTime = Date.now()

    try {
      // 使用fetch进行HTTP ping测试
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 3000)

      const response = await fetch(`https://${testUrl}`, {
        method: "HEAD",
        signal: controller.signal,
        cache: "no-cache",
      })

      clearTimeout(timeoutId)
      const latency = Date.now() - startTime

      return {
        latency,
        success: response.ok,
      }
    } catch (error) {
      const latency = Date.now() - startTime

      return {
        latency,
        success: false,
      }
    }
  }

  /**
   * 估算网络带宽
   * @param latency 延迟
   * @param packetLoss 丢包率
   * @returns 估算带宽(Mbps)
   */
  private estimateBandwidth(latency: number, packetLoss: number): number {
    if (latency <= 0 || packetLoss >= 50) return 0

    // 基于延迟和丢包率的简单带宽估算
    let baseBandwidth = 100 // 基础带宽100Mbps

    // 延迟影响
    if (latency > 1000) baseBandwidth *= 0.1
    else if (latency > 500) baseBandwidth *= 0.3
    else if (latency > 200) baseBandwidth *= 0.6
    else if (latency > 100) baseBandwidth *= 0.8

    // 丢包率影响
    if (packetLoss > 10) baseBandwidth *= 0.1
    else if (packetLoss > 5) baseBandwidth *= 0.3
    else if (packetLoss > 1) baseBandwidth *= 0.6

    return Math.round(baseBandwidth)
  }

  /**
   * 计算网络质量综合分数
   * @param latency 延迟
   * @param jitter 抖动
   * @param packetLoss 丢包率
   * @param bandwidth 带宽
   * @returns 质量分数(0-100)
   */
  private calculateNetworkQualityScore(latency: number, jitter: number, packetLoss: number, bandwidth: number): number {
    let score = 100

    // 延迟评分 (40%权重)
    if (latency > 1000) score -= 40
    else if (latency > 500) score -= 30
    else if (latency > 200) score -= 20
    else if (latency > 100) score -= 10

    // 抖动评分 (20%权重)
    if (jitter > 100) score -= 20
    else if (jitter > 50) score -= 15
    else if (jitter > 20) score -= 10
    else if (jitter > 10) score -= 5

    // 丢包率评分 (30%权重)
    if (packetLoss > 10) score -= 30
    else if (packetLoss > 5) score -= 20
    else if (packetLoss > 1) score -= 10
    else if (packetLoss > 0.1) score -= 5

    // 带宽评分 (10%权重)
    if (bandwidth < 10) score -= 10
    else if (bandwidth < 50) score -= 5

    return Math.max(0, Math.min(100, score))
  }

  /**
   * 根据质量分数获取质量等级
   * @param score 质量分数
   * @returns 质量等级
   */
  private getQualityLevel(score: number): "excellent" | "good" | "fair" | "poor" | "very_poor" {
    if (score >= 90) return "excellent"

    if (score >= 75) return "good"

    if (score >= 60) return "fair"

    if (score >= 40) return "poor"

    return "very_poor"
  }

  /**
   * 生成网络优化建议
   * @param latency 延迟
   * @param jitter 抖动
   * @param packetLoss 丢包率
   * @param qualityLevel 质量等级
   * @returns 建议列表
   */
  private generateNetworkRecommendations(
    latency: number,
    jitter: number,
    packetLoss: number,
    qualityLevel: string,
  ): string[] {
    const recommendations: string[] = []

    if (latency > 500) {
      recommendations.push("网络延迟较高，建议检查网络连接或更换网络环境")
    }

    if (jitter > 50) {
      recommendations.push("网络抖动较大，可能存在网络不稳定问题")
    }

    if (packetLoss > 5) {
      recommendations.push("丢包率较高，建议检查网络设备或联系网络服务商")
    }

    if (qualityLevel === "poor" || qualityLevel === "very_poor") {
      recommendations.push("网络质量较差，建议优化网络环境或使用备用网络")
    }

    if (recommendations.length === 0) {
      recommendations.push("网络质量良好，无需特殊优化")
    }

    return recommendations
  }

  /**
   * 批量网络质量检测
   * @param testUrls 测试URL列表
   * @param testDuration 测试持续时间
   * @returns 各URL的网络质量结果
   */
  public async batchNetworkQualityTest(
    testUrls: string[],
    testDuration = 3000,
  ): Promise<Map<string, NetworkQualityResult>> {
    console.log(`[NodeSelectionModule] 开始批量网络质量检测，URL数量: ${testUrls.length}`)

    const results = new Map<string, NetworkQualityResult>()

    // 并发执行网络质量测试
    const promises = testUrls.map(async (url) => {
      try {
        const result = await this.performNetworkQualityTest(url, testDuration)
        results.set(url, result)
      } catch (error) {
        console.error(`[NodeSelectionModule] URL ${url} 网络质量检测失败:`, error)
        // 设置默认的失败结果
        results.set(url, {
          latency: -1,
          jitter: -1,
          packetLoss: 100,
          bandwidth: 0,
          qualityScore: 0,
          qualityLevel: "very_poor",
          recommendations: ["网络质量检测失败"],
        })
      }
    })

    await Promise.allSettled(promises)

    console.log(`[NodeSelectionModule] 批量网络质量检测完成，成功检测: ${results.size}/${testUrls.length}`)

    return results
  }
}
