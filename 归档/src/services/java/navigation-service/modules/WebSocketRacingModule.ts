import CryptoJS from "crypto-js"
import { v4 as uuidv4 } from "uuid"

import { NavMessage, NavMessage_DataType, IMServerListResponseBody } from "~/proto/nav3"
import { fetchPublicNetwork } from "~/services/java/ip"
import { NetworkBaseConfig } from "~/services/java/navigation-service"
import { updateFallbackEndpoints } from "~/services/java/navigation-service/cacheFallbackEndpoints"
import { NavURLItem } from "~/services/java/navigation-service/modules/HttpDNSModule"
import { session } from "~/session"
import { encryptMd5 } from "~/utils"
import { getFullAppVersion } from "~/utils/common"

/**
 * 节点信息接口
 */

type NodeURLItem = {
  url: string
  ip: string
  port: number
  weight: number
}
export interface NodeInfo {
  data?: {
    http: Array<NodeURLItem[]>
    websocket: Array<NodeURLItem[]>
    httpConfig?: any
    websocketUrl?: string
    websocketLatency?: number
  }
  resultNavCode?: number
  url: string
  latency: number
  success: boolean
  error?: string
  errorData?: any
  isTimeout?: boolean // 是否为超时错误
  isFallback?: boolean // 是否为兜底地址
}

/**
 * WebSocket竞速模块
 * 负责并发测试多个WebSocket节点的连接性能
 */
export class WebSocketRacingModule {
  private corporateAppId: string
  private networkConfig: NetworkBaseConfig
  private isInChina = true // 默认在国内

  TIMEOUT_DURATION = 10000 // 10秒超时

  constructor(corporateAppId: string, networkConfig: NetworkBaseConfig) {
    this.corporateAppId = corporateAppId
    this.networkConfig = networkConfig
  }

  /**
   * 设置地区信息
   * @param isInChina 是否在国内
   */
  public setRegion(isInChina: boolean): void {
    this.isInChina = isInChina
  }

  /*
   * 创建链接所需要发送的消息
   *
   * */
  public async creatMessage() {
    const timestamp = Date.now()
    // 是否为公共打包的应用
    const isIndependent = this.networkConfig.env === "independent"

    // app类型 0:公共打包 1:独立打包
    const appType = isIndependent ? 1 : 0

    // 客户端版本
    const clientVersion = getFullAppVersion()

    //设备类型
    const deviceType = session.deviceType

    // 客户端IP地址
    const clientIp = await fetchPublicNetwork()
    const nonce = uuidv4()

    // 动态判断地区：使用实例变量中的地区信息
    const region = this.isInChina ? "CN" : "US"

    const request = {
      appId: this.corporateAppId,
      appType,
      clientVersion,
      // 国内 US:国外 CN:国内
      region,
      deviceType,
      timestamp,
      clientIp,
      sdkVersion: "",
      signature: "",
      nonce,
    }
    // 签名原文 = app_id + appType(value) + client_version + region + device_type + timestamp + nonce
    const signKey =
      request.appId + request.appType + request.clientVersion + request.region + request.deviceType + timestamp + nonce
    const sign = this.encryptWithAES(signKey)

    const payloadObj: NavMessage = {
      dataType: NavMessage_DataType.imServerListReq,
      dataBody: {
        oneofKind: "imServerListRequest",
        imServerListRequest: {
          ...request,
          signature: sign,
        },
      },
    }

    const payload = NavMessage.toBinary(payloadObj)
    const sendBuffer = this.encodeWithVarintLength(payload)

    return sendBuffer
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

  // 生成AES密钥（SHA-256哈希）
  generateAesKey() {
    const { AES_AK, AES_SK } = this.networkConfig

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

  /**
   * 使用WebSocket竞速获取第一个成功的节点信息
   * @param nodes 节点列表
   * @returns 第一个成功的节点信息，如果没有成功节点则返回null
   */
  public async racingWebSocketNodes(nodes: NavURLItem[]): Promise<NodeInfo | null> {
    console.log(`[WebSocketRacingModule] 开始WebSocket节点竞速，节点数量: ${nodes.length}`)

    // 限制并发数量，避免同时创建过多连接
    const chunks = this.chunkArray(nodes, 10)
    let errorNodeInfo: NodeInfo | undefined = undefined

    for (const chunk of chunks) {
      // 创建竞速Promise，第一个成功的节点会被返回
      const racingPromise = this.raceWebSocketNodes(chunk)

      try {
        const result = await racingPromise

        if (result && result.success) {
          console.log(`[WebSocketRacingModule] 找到第一个成功节点: ${result.url}, 延迟: ${result.latency}ms`)

          return result
        } else if (result && result.errorData) {
          errorNodeInfo = result
        }

        console.log(`[WebSocketRacingModule] 当前批次没有成功节点，继续下一个批次`)
      } catch (error) {
        console.error(`[WebSocketRacingModule] 当前批次处理出错:`, error)
        // 继续下一个批次
      }
    }

    console.log(`[WebSocketRacingModule] WebSocket竞速完成，没有找到成功的节点`)

    if (errorNodeInfo) {
      return errorNodeInfo
    }

    return null
  }

  /**
   * 真正的竞速逻辑：并发测试多个节点，返回第一个成功的
   * @param nodes 节点列表
   * @returns 第一个成功的节点信息
   */
  private async raceWebSocketNodes(nodes: NavURLItem[]): Promise<NodeInfo | null> {
    return new Promise((resolve) => {
      let hasResolved = false
      const promises = nodes.map(async (node) => {
        try {
          const result = await this.testWebSocketNode(node)

          // 如果找到成功的节点且还没有其他节点成功，则返回
          if (result.success && !hasResolved) {
            hasResolved = true
            resolve(result)
          }

          return result
        } catch (error) {
          // 节点失败，继续等待其他节点
          return {
            url: node.url,
            latency: 0,
            success: false,
            resultNavCode: node.navCode,
            error: error instanceof Error ? error.message : "连接失败",
            errorData: error,
            isTimeout: false, // catch 到的错误不是直接超时（已在 testWebSocketNode 中处理）
          } as NodeInfo
        }
      })

      // 如果所有节点都失败，等待所有Promise完成后返回null
      Promise.allSettled(promises).then((result) => {
        if (!hasResolved) {
          let data: any = {}
          result.forEach((item) => {
            if (item.status === "fulfilled" && item.value.errorData?.message1) {
              data = item.value

              return
            }
          })

          if (data.errorData) {
            resolve(data)
          } else {
            resolve(null)
          }
        }
      })
    })
  }

  /**
   * 全量检测所有 WebSocket 节点的连接情况（参考 racingWebSocketNodes 的分批并发思路）
   * @param nodes 节点列表
   * @param concurrency 单批并发上限，默认 10
   */
  public async detectAllWebSocketNodes(nodes: NavURLItem[], concurrency = 10): Promise<NodeInfo[]> {
    console.log(
      `[WebSocketRacingModule] 开始全量检测 WebSocket 节点，节点数量: ${nodes.length}，并发上限: ${concurrency}`,
    )

    const chunks = this.chunkArray(nodes, Math.max(1, concurrency))
    const results: Array<NodeInfo> = []

    for (const chunk of chunks) {
      const batch = await Promise.all(
        chunk.map(async (node) => {
          try {
            const res = await this.testWebSocketNode(node)

            return { ...res, isFallback: node.isFallback }
          } catch (error: any) {
            return {
              url: node.url,
              resultNavCode: (node as any).navCode,
              latency: 0,
              success: false,
              error: error?.message || "连接失败",
              errorData: error,
              isTimeout: false, // catch 到的错误不是直接超时（已在 testWebSocketNode 中处理）
              isFallback: node.isFallback,
            }
          }
        }),
      )

      results.push(...batch)
    }

    return results
  }

  /**
   * 测试单个WebSocket节点
   * @param nodeUrl 节点URL
   * @returns 节点信息
   */
  private async testWebSocketNode(nodeUrl: NavURLItem): Promise<NodeInfo> {
    const startTime = Date.now()
    let timeoutId: any
    let isSettled = false // 标记 Promise 是否已经 resolve/reject
    let isTimeout = false // 标记是否为超时

    try {
      const message = await this.creatMessage()
      const wsUrl = `ws://${nodeUrl.url}/nav`
      const ws = new WebSocket(wsUrl)

      const result = await new Promise<NodeInfo>((resolve, reject) => {
        timeoutId = window.setTimeout(() => {
          console.log("WebSocket 连接超时")

          if (!isSettled) {
            isSettled = true
            isTimeout = true // 标记为超时
            reject(new Error("WebSocket连接超时"))
          }

          if (ws && ws.readyState !== WebSocket.CLOSED) {
            ws.close()
          }
        }, this.TIMEOUT_DURATION)

        ws.onopen = () => {
          console.log("WebSocket 连接已建立", wsUrl)

          if (ws && message) {
            ws.send(message)
          }
        }

        ws.onmessage = async (event) => {
          const arrayBuffer = await event.data.arrayBuffer()
          const payload = new Uint8Array(arrayBuffer)
          // 解码带长度前缀的消息
          const { data: messageData } = this.decodeWithVarintLength(payload)
          const result = NavMessage.fromBinary(messageData)
          console.log("WebSocket 接收消息", { result, wsUrl })

          if (
            result.dataType === NavMessage_DataType.imServerListResp &&
            result.dataBody.oneofKind === "imServerListResponse"
          ) {
            const { statusCode, message } = result.dataBody.imServerListResponse
            const errorMessage = {
              message1: message,
              resultNavCode: nodeUrl.navCode,
              status: false,
              code: 404,
              statusCode,
            }

            switch (statusCode) {
              case 200000: {
                try {
                  // 处理加密响应
                  const responseBody = await this.handleEncryptedResponse(result.dataBody.imServerListResponse)

                  if (!responseBody) {
                    throw new Error("处理加密响应失败")
                  }

                  const { imEndpoints, fallbackEndpoints, meta } = responseBody

                  const websocketObj: Record<string, NodeURLItem> = {}
                  const httpObj: Record<string, NodeURLItem> = {}

                  imEndpoints.forEach((item) => {
                    if (item.status === "ACTIVE") {
                      item.protocols.forEach((protocol) => {
                        if (protocol === "http") {
                          const ip = item.ip.replace(/^https?:\/\//, "")

                          const data = {
                            url: `https://${ip}:${item.port}`,
                            ip: ip,
                            port: item.port,
                            weight: item.weight,
                          }

                          if (!httpObj[data.url]) {
                            httpObj[data.url] = data
                          }
                        } else if (protocol === "websocket") {
                          const ip = item.ip.replace(/^https?:\/\//, "")

                          const data = {
                            url: `${ip}:${item.port}`,
                            ip: ip,
                            port: item.port,
                            weight: item.weight,
                          }

                          if (!websocketObj[data.url]) {
                            websocketObj[data.url] = data
                          }
                        }
                      })
                    }
                  })

                  const http = Object.values(httpObj)
                  const websocket = Object.values(websocketObj)

                  if (fallbackEndpoints) {
                    // 更新本地的兜底地址
                    await updateFallbackEndpoints(
                      this.networkConfig.env,
                      fallbackEndpoints,
                      meta?.config?.loganUrls?.[0],
                      meta?.config?.sentryUrls?.[0],
                    )
                  }

                  if (!isSettled) {
                    isSettled = true
                    resolve({
                      data: {
                        websocket: this.formatNodeList(websocket),
                        http: this.formatNodeList(http),
                      },
                      url: nodeUrl.url,
                      resultNavCode: nodeUrl.navCode,
                      latency: Date.now() - startTime,
                      success: true,
                    })
                  }

                  ws?.close()

                  return
                } catch (decryptError) {
                  console.error("=>(WebSocketRacingModule.ts:292) responseBody 解密失败:", decryptError)

                  if (!isSettled) {
                    isSettled = true
                    reject({ message: "响应数据解密失败", ...errorMessage })
                  }

                  ws?.close()

                  return
                }
              }
              case 400001: {
                if (!isSettled) {
                  isSettled = true
                  reject({ message: "消息数据缺失", errorCode: "02", ...errorMessage })
                }

                ws?.close()

                return
              }
              case 400002: {
                if (!isSettled) {
                  isSettled = true
                  reject({ message: "企业号错误", errorCode: "01", ...errorMessage })
                }

                ws?.close()

                return
              }
              case 400003: {
                if (!isSettled) {
                  isSettled = true
                  reject({ message: "无效的地区", errorCode: "03", ...errorMessage })
                }

                ws?.close()

                return
              }
              case 400004: {
                if (!isSettled) {
                  isSettled = true
                  reject({ message: "无效的客户端版本", errorCode: "03", ...errorMessage })
                }

                ws?.close()

                return
              }
              case 500001: {
                if (!isSettled) {
                  isSettled = true
                  reject({ message: "服务器内部错误", errorCode: "03", ...errorMessage })
                }

                ws?.close()

                return
              }
              case 500002: {
                if (!isSettled) {
                  isSettled = true
                  reject({ message: "导航数据格式错误", errorCode: "03", ...errorMessage })
                }

                ws?.close()

                return
              }
              case 500003: {
                if (!isSettled) {
                  isSettled = true
                  reject({ message: "JSON解析错误", errorCode: "03", ...errorMessage })
                }

                ws?.close()

                return
              }
              case 500004: {
                if (!isSettled) {
                  isSettled = true
                  reject({ message: "服务器端点解析错误", errorCode: "03", ...errorMessage })
                }

                ws?.close()

                return
              }
              default: {
                if (!isSettled) {
                  isSettled = true
                  reject({ message: "未知错误", errorCode: "03", ...errorMessage })
                }

                return
              }
            }
          }
        }

        ws.onerror = (error) => {
          if (!isSettled) {
            isSettled = true
            reject(new Error("WebSocket连接错误"))
          }

          ws.close()
        }

        ws.onclose = () => {
          console.log("WebSocket 连接已关闭", wsUrl)

          // 清除超时计时器
          if (timeoutId) {
            clearTimeout(timeoutId)
          }

          // 如果连接立即关闭且没有触发onopen，说明连接失败
          // 只有在 Promise 未结算的情况下才 reject
          if (!isSettled && Date.now() - startTime < 100) {
            isSettled = true
            reject(new Error("WebSocket连接被拒绝"))
          }
        }
      })

      return result
    } catch (error: any) {
      const latency = Date.now() - startTime

      return {
        url: nodeUrl.url,
        resultNavCode: nodeUrl.navCode,
        latency,
        success: false,
        error: error?.message || "连接失败",
        errorData: error,
        isTimeout, // 返回超时标识
      }
    }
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

  /*
   * 按照权重优先级,从新格式化节点列表
   *
   * */
  private formatNodeList(nodes: NodeURLItem[]): Array<NodeURLItem[]> {
    const nodeList = nodes.reduce<Record<number, NodeURLItem[]>>((acc, item) => {
      if (acc[item.weight]) {
        acc[item.weight].push(item)
      } else {
        acc[item.weight] = [item]
      }

      return acc
    }, {})

    return Object.values(nodeList)
  }

  /**
   * 创建超时Promise
   * @param message 超时消息
   * @param timeout 超时时间（毫秒）
   * @returns 超时Promise
   */
  private createTimeoutPromise(message: string, timeout?: number): Promise<never> {
    // 已移除外部使用，保留方法以兼容旧调用，但不再被 testWebSocketNode 使用
    return new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error(message))
      }, timeout || this.TIMEOUT_DURATION)
    })
  }

  /**
   * 将数组分割成指定大小的块
   * @param array 要分割的数组
   * @param chunkSize 块大小
   * @returns 分割后的数组块
   */
  private chunkArray<T>(array: T[], chunkSize: number): T[][] {
    const chunks: T[][] = []
    for (let i = 0; i < array.length; i += chunkSize) {
      chunks.push(array.slice(i, i + chunkSize))
    }

    return chunks
  }

  /**
   * 快速竞速（只测试前N个节点）
   * @param nodes 节点列表
   * @param limit 限制测试的节点数量
   * @returns 最快响应的节点信息
   */
  public async quickRacing(nodes: string[], limit = 3): Promise<NodeInfo | null> {
    console.log(`[WebSocketRacingModule] 开始快速竞速，测试前 ${limit} 个节点`)

    const limitedNodes = nodes.slice(0, limit)

    return null
    // return this.racingWebSocketNodes(limitedNodes)
  }

  /**
   * 处理加密响应
   * @param response IMServerListResponse 响应对象
   * @returns 解析后的 IMServerListResponseBody 或 null
   */
  private async handleEncryptedResponse(response: any): Promise<IMServerListResponseBody | null> {
    try {
      // 2. 解密响应体
      const encryptedBody = response.responseBody

      if (!encryptedBody || encryptedBody.length === 0) {
        console.error("响应体为空")

        return null
      }

      // 确保 encryptedBody 是 Uint8Array 类型
      let encryptedData: Uint8Array

      if (encryptedBody instanceof Uint8Array) {
        encryptedData = encryptedBody
      } else if (Array.isArray(encryptedBody)) {
        encryptedData = new Uint8Array(encryptedBody)
      } else {
        console.error(`[WebSocketRacingModule] 不支持的加密数据类型:`, typeof encryptedBody)

        return null
      }

      // AesEncryptUtils 解密
      const md5Key = encryptMd5(this.corporateAppId)
      const decryptedBytes = AesEncryptUtils.decryptBytes(encryptedData, md5Key)

      if (!decryptedBytes) {
        console.error(`[WebSocketRacingModule] AES解密失败`)

        return null
      }

      // console.log(`[WebSocketRacingModule] 解密后的字节数据长度:`, decryptedBytes.length)

      // 6. 解析为响应体对象
      const responseBody = IMServerListResponseBody.fromBinary(decryptedBytes)
      console.log(`[WebSocketRacingModule] 解析后的 IMServerListResponseBody:`, responseBody)

      return responseBody
    } catch (error) {
      console.error("[WebSocketRacingModule] 处理加密响应失败:", error)

      return null
    }
  }

  /**
   * 获取节点统计信息
   * @param nodeInfos 节点信息列表
   * @returns 统计信息
   */
  public getNodeStatistics(nodeInfos: NodeInfo[]): {
    total: number
    successful: number
    failed: number
    averageLatency: number
    minLatency: number
    maxLatency: number
  } {
    const successfulNodes = nodeInfos.filter((n) => n.success)
    const latencies = successfulNodes.map((n) => n.latency)

    return {
      total: nodeInfos.length,
      successful: successfulNodes.length,
      failed: nodeInfos.length - successfulNodes.length,
      averageLatency: latencies.length > 0 ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0,
      minLatency: latencies.length > 0 ? Math.min(...latencies) : 0,
      maxLatency: latencies.length > 0 ? Math.max(...latencies) : 0,
    }
  }
}

/**
 * AES 加密工具类 - JavaScript 版本
 * 基于 Java AesEncryptUtils 实现，使用 CryptoJS 和 AES-ECB 模式
 * @author hunter
 */
class AesEncryptUtils {
  static ALGORITHM = "AES-ECB"
  static AES_KEY_LEN = 128

  /**
   * 生成密钥
   * @param {string} myKey - 原始密钥字符串
   * @returns {any} - 生成的密钥
   */
  static generateKey(myKey: string): any {
    try {
      // 将字符串转换为 UTF-8 字节数组
      const encoder = new TextEncoder()
      const keyBytes = encoder.encode(myKey)

      // 使用 SHA-1 哈希
      const hash = CryptoJS.SHA1(CryptoJS.lib.WordArray.create(keyBytes))

      // 截取前 16 字节作为 AES 密钥
      const aesKeyBytes = hash.words.slice(0, 4) // 4 words = 16 bytes
      const aesKey = CryptoJS.lib.WordArray.create(aesKeyBytes, 16)

      return aesKey
    } catch (error) {
      console.error("Error while generating key:", error)
      throw error
    }
  }

  /**
   * 加密字节数组
   * @param {Uint8Array} encryptBytes - 要加密的字节数组
   * @param {string} secret - 密钥字符串
   * @returns {Uint8Array|null} - 加密后的字节数组，失败返回 null
   */
  static encryptBytes(encryptBytes: Uint8Array, secret: string): Uint8Array | null {
    try {
      const key = this.generateKey(secret)

      // 将 Uint8Array 转换为 CryptoJS WordArray
      const wordArray = CryptoJS.lib.WordArray.create(encryptBytes)

      // 使用 AES-ECB 模式加密
      const encrypted = CryptoJS.AES.encrypt(wordArray, key, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7,
      })

      // 将加密结果转换为 Uint8Array
      const encryptedWords = encrypted.ciphertext.words
      const encryptedBytes = new Uint8Array(encryptedWords.length * 4)

      for (let i = 0; i < encryptedWords.length; i++) {
        const word = encryptedWords[i]
        encryptedBytes[i * 4] = (word >>> 24) & 0xff
        encryptedBytes[i * 4 + 1] = (word >>> 16) & 0xff
        encryptedBytes[i * 4 + 2] = (word >>> 8) & 0xff
        encryptedBytes[i * 4 + 3] = word & 0xff
      }

      return encryptedBytes
    } catch (error) {
      console.error("Error while encrypting:", error)

      return null
    }
  }

  /**
   * 解密字节数组
   * @param {Uint8Array} strToDecrypt - 要解密的字节数组
   * @param {string} secret - 密钥字符串
   * @returns {Uint8Array|null} - 解密后的字节数组，失败返回 null
   */
  static decryptBytes(strToDecrypt: Uint8Array, secret: string): Uint8Array | null {
    try {
      // console.log(`[AesEncryptUtils] 开始解密，数据长度: ${strToDecrypt.length}, 密钥: ${secret}`)

      const key = this.generateKey(secret)
      // console.log(`[AesEncryptUtils] 密钥生成成功`)

      // 检查数据长度
      if (strToDecrypt.length === 0) {
        console.error(`[AesEncryptUtils] 加密数据为空`)

        return null
      }

      // 将 Uint8Array 转换为 CryptoJS WordArray
      const encryptedWordArray = CryptoJS.lib.WordArray.create(strToDecrypt)
      // console.log(`[AesEncryptUtils] 转换为WordArray成功，长度: ${encryptedWordArray.sigBytes}`)

      // 创建 CipherParams 对象
      const cipherParams = CryptoJS.lib.CipherParams.create({
        ciphertext: encryptedWordArray,
      })

      // 使用 AES-ECB 模式解密
      const decrypted = CryptoJS.AES.decrypt(cipherParams, key, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7,
      })

      // console.log(`[AesEncryptUtils] 解密完成，结果长度: ${decrypted.sigBytes}`)

      // 将解密结果转换为 Uint8Array
      const decryptedWords = decrypted.words
      const decryptedBytes = new Uint8Array(decrypted.sigBytes)

      for (let i = 0; i < decryptedWords.length; i++) {
        const word = decryptedWords[i]
        const byteOffset = i * 4

        if (byteOffset < decryptedBytes.length) decryptedBytes[byteOffset] = (word >>> 24) & 0xff

        if (byteOffset + 1 < decryptedBytes.length) decryptedBytes[byteOffset + 1] = (word >>> 16) & 0xff

        if (byteOffset + 2 < decryptedBytes.length) decryptedBytes[byteOffset + 2] = (word >>> 8) & 0xff

        if (byteOffset + 3 < decryptedBytes.length) decryptedBytes[byteOffset + 3] = word & 0xff
      }

      // console.log(`[AesEncryptUtils] 解密成功，最终结果长度: ${decryptedBytes.length}`)

      return decryptedBytes
    } catch (error) {
      console.error("[AesEncryptUtils] 解密过程中发生错误:", error)
      console.error("[AesEncryptUtils] 错误详情:", {
        name: error instanceof Error ? error.name : "Unknown",
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      })

      return null
    }
  }

  /**
   * 将字符串转换为 Uint8Array
   * @param {string} str - 字符串
   * @returns {Uint8Array} - 字节数组
   */
  static stringToBytes(str: string): Uint8Array {
    const encoder = new TextEncoder()

    return encoder.encode(str)
  }

  /**
   * 将 Uint8Array 转换为字符串
   * @param {Uint8Array} bytes - 字节数组
   * @returns {string} - 字符串
   */
  static bytesToString(bytes: Uint8Array): string {
    const decoder = new TextDecoder()

    return decoder.decode(bytes)
  }

  /**
   * 将 Base64 字符串转换为 Uint8Array
   * @param {string} base64 - Base64 字符串
   * @returns {Uint8Array} - 字节数组
   */
  static base64ToBytes(base64: string): Uint8Array {
    const binaryString = atob(base64)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }

    return bytes
  }

  /**
   * 将 Uint8Array 转换为 Base64 字符串
   * @param {Uint8Array} bytes - 字节数组
   * @returns {string} - Base64 字符串
   */
  static bytesToBase64(bytes: Uint8Array): string {
    let binaryString = ""
    for (let i = 0; i < bytes.length; i++) {
      binaryString += String.fromCharCode(bytes[i])
    }

    return btoa(binaryString)
  }
}
