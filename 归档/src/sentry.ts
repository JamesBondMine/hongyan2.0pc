import * as Sentry from "@sentry/react"

import { session } from "~/session"

import imconfig from "../imconfig.json"

export function initSentryMonitor() {
  const url = imconfig.sentryDsn

  if (url) {
    Sentry.init({
      dsn: url,
      initialScope: {
        user: { userId: "", data: {} },
      },
      integrations: [Sentry.browserTracingIntegration()],
      // 会话回放采样率
      replaysSessionSampleRate: 0.01, // 1%的常规会话会被记录
      replaysOnErrorSampleRate: 0.5, // 错误发生时100%记录回放
      tracesSampleRate: 0.1, //  性能监控采样率
      beforeSend(event) {
        if (event.user) {
          event.user["userId"] = session.userId || "无"
          event.user["username"] = session.username || "无"
          event.user["data"] = {
            deviceId: session.deviceUuid,
            licenseId: session.corporateNum,
            isDirect: session.deviceUuid,
          }
        }

        return event
      },
    })
  }
}
