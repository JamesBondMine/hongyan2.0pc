type RacingType = "oss" | "http" | "tcp" | "json"

interface OssConfigRequestResult {
  type: RacingType
  isSuccess: boolean
  status?: number
  message?: string
  url: string
  traceId?: string
}

let ossConfigRequestResult: OssConfigRequestResult[] = []

// 企业号输入错误次数记录
const corpIdRetryTimes = 0

export const resetOssConfigRequestResult = () => {
  ossConfigRequestResult = []
}

export const getOssConfigRequestResult = (): OssConfigRequestResult[] => {
  const shortMap: RacingType[] = ["oss", "http", "tcp", "json"]

  // result sort
  return shortMap.reduce((acc, cur) => {
    // @ts-ignore
    return acc.concat(ossConfigRequestResult.filter((item) => item.type === cur))
  }, [])
}

export function webSocket(socketUrl: string) {
  const wsUrl = `wss://${socketUrl}/ws`

  return new Promise<string>((resolve, reject) => {
    try {
      const ws = new WebSocket(wsUrl)
      localStorage.setItem("wsUrl", wsUrl)
      // 监听 WebSocket 事件
      ws.onopen = () => {
        console.log(`WebSocket 连接已建立, ${wsUrl}`)
        ws.close()
        resolve(wsUrl)
      }

      ws.onclose = () => {
        console.log(`WebSocket 连接已关闭, ${wsUrl}`)
      }
      ws.onerror = (error) => {
        console.log("WebSocket 连接失败", error)
        ws.close()
        reject({ message: "WebSocket 连接失败", status: false, readyState: ws.readyState })
      }
    } catch (error) {
      console.log("WebSocket 创建失败", error)
      reject({ message: "WebSocket 连接失败", status: false, readyState: 3 })
    }
  })
}
