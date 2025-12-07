/**
 * Sentry 错误上报服务
 * 监听主进程通过 IPC 发送的错误信息，并上报到 Sentry
 */

import * as Sentry from "@sentry/react"

/**
 * 初始化主进程错误监听器
 * 接收来自主进程的崩溃信息并上报到 Sentry
 */
export function initMainProcessErrorReporter() {
  if (!window.__ELECTRON_CONTEXT_BRIDGE__?.onMainProcessError) {
    console.warn("主进程错误监听器不可用")

    return
  }

  window.__ELECTRON_CONTEXT_BRIDGE__.onMainProcessError((errorInfo: any) => {
    console.log("收到主进程错误:", errorInfo)

    const { errorType, processType, message, stack, level = "error", timestamp, ...extraInfo } = errorInfo

    // 创建 Error 对象
    const error = new Error(message || `${processType} 进程错误: ${errorType}`)

    if (stack) {
      error.stack = stack
    }

    // 确定 Sentry 级别
    const sentryLevel: Sentry.SeverityLevel =
      level === "fatal" ? "fatal" : level === "warning" ? "warning" : level === "info" ? "info" : "error"

    // 上报到 Sentry
    Sentry.captureException(error, {
      level: sentryLevel,
      tags: {
        errorType,
        processType,
        source: "main-process-ipc",
      },
      extra: {
        timestamp,
        ...extraInfo,
      },
    })

    console.log(`主进程错误已上报到 Sentry: ${errorType}`)
  })
}
