import { format } from "date-fns"
import { useCallback, useEffect, useRef } from "react"

import { buildPingRequest, PingResponse } from "~/proto"
import { generateId } from "~/utils"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"

import type { SendMessageFunction } from "./types"

const PIN_TIMEOUT = 15 * 1000

/**
 * 返回 Ping handler
 *
 * @param authenticated 当前用户是否已认证
 * @param sendMessage 发送消息
 * @param close 关闭连接
 * @returns 消息 handler
 */
export const usePingHandler = (authenticated: boolean, sendMessage: SendMessageFunction, close: () => void) => {
  // 缓存上次发送的 ping 消息 ids
  const lastPingMessageIdsRef = useRef<string[]>([])
  const setIntervalHandle = useRef<number>()
  // const lostPongTimes = useRef<number>(0)
  // const persistTime = useRef<number>(0)

  function connectionCheck(timeout?: number) {
    // console.log(format(new Date(), "mm分ss秒"), `心跳间隔${performance.now() - persistTime.current}`)
    // persistTime.current = performance.now()

    const lastPingIds = lastPingMessageIdsRef.current

    // 连续三次未收到 pong，主动断开 触发重连
    if (lastPingIds.length === 3) {
      // 上报日志
      delayLogReport(
        "pin 检查失败",
        { attachContent: `没有接到 pin 消息的返回，已经超时，直接判断链接丢失，开始主动断开链接` },
        LOG_TYPE.LONG_CONNECT,
      )
      console.error("pin 连接丢失，主动断开连接")
      close()

      return
    }

    // 生成新的消息 ID，记录 ID 并发送（接收到 Ping 消息回复时检查并清除消息 ID 的记录）
    const messageId = `PING-${generateId()}`
    const { payload, payloadObject } = buildPingRequest(messageId)

    lastPingMessageIdsRef.current = [...lastPingIds, messageId]
    console.log("发送 pin 消息", payloadObject)

    // 若存在时间，则是主动发起的，则上报日志
    if (timeout) {
      delayLogReport(
        "消息发送失败 - 发起 pin 检查",
        { attachContent: `pinId：${messageId}，pin 消息已经发启，等待响应` },
        LOG_TYPE.LONG_CONNECT,
      )
    }

    sendMessage(payload, payloadObject)
    setIntervalHandle.current = window.setTimeout(connectionCheck, timeout || PIN_TIMEOUT)
  }

  // 监听和汇报链接建立和认证状态，并通过心跳包保持长链接
  useEffect(() => {
    console.log("????", authenticated)

    if (authenticated) {
      console.log(format(new Date(), "mm分ss秒"), "usePingHandler:长连接已建立")

      // hack 防止浏览器进入Intensive throttling状态后 定时器被设置成60s,长连接会被断开
      // https://developer.chrome.com/blog/timer-throttling-in-chrome-88#chained_timers:~:text=The%20page%20has%20been%20silent%20for%20at%20least%2030%20seconds.
      // setInterval(() => (document.title = Math.random() + ""), 500)
      window.clearTimeout(setIntervalHandle.current)
      connectionCheck()
    } else {
      // 重置消息 ID
      lastPingMessageIdsRef.current = []
    }

    return () => {
      console.log("effect return") // ? closeWebSocket()的时候这里会执行
      window.clearTimeout(setIntervalHandle.current)
    }
  }, [authenticated, sendMessage])

  // 处理 Ping 响应
  const handlePingResponse = useCallback((response: PingResponse) => {
    console.log("接受 pin 消息", response)

    const { messageId } = response
    const lastPingIds = lastPingMessageIdsRef.current
    // 是否 pin 成功
    const isPinSuccess = lastPingIds.includes(messageId)

    // 如果为发送消息失败的接收 pin 消息，上传日志
    if (lastPingIds.includes("messageId")) {
      // 上报日志
      delayLogReport(
        "消息发送失败 - pin 检查结果",
        { attachContent: `pinId：${messageId}，pin 消息状态 ${isPinSuccess}`, response },
        LOG_TYPE.LONG_CONNECT,
      )
    }

    if (isPinSuccess) {
      lastPingMessageIdsRef.current = []
    }
  }, [])

  // 发起ping请求
  function initiatingAPingRequest() {
    delayLogReport(
      "消息发送失败 - 发起 pin 检查，先检查认证状态",
      { attachContent: `认证状态：${authenticated}，开始准备发起 pin 检查，最长等待 10s，检查 ping 请求` },
      LOG_TYPE.LONG_CONNECT,
    )

    if (authenticated) {
      // 最多缓存三次，避免连续多次发送ping，这里为主动发起，所以重制前两次，发起后，下次发起时，只会检查最后一次是否接收到
      lastPingMessageIdsRef.current = ["messageId", "messageId"]

      console.log(format(new Date(), "mm分ss秒"), "usePingHandler:长连接已建立")
      connectionCheck(10 * 1000)
    } else {
      // 重置消息 ID
      lastPingMessageIdsRef.current = []
    }
  }

  return { handlePingResponse, initiatingAPingRequest }
}
