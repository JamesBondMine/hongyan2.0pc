import { format, subDays } from "date-fns"
import { isObject, isString } from "lodash"
import Logan from "logan-web-vite"
import { ResultMsg } from "logan-web-vite/build/interface"
import Storage from "store"

import { OssStorage } from "~/constant"
import { session } from "~/session"
import { getFullAppVersion } from "~/utils/common"
import { logInfo } from "~/utils/logger"

// 上报日志定时器
let timer: NodeJS.Timeout

// 日志类型
export enum LOG_TYPE {
  // 自定义日志
  CUSTOM = 0,
  // 崩溃日志
  CRASH = 1,
  // 长连接日志
  LONG_CONNECT = 2,
  // 短连接日志
  SHORT_CONNECT = 3,
}

// 日志内容处理
type DisposeLogContentType = string | { attachContent?: string; [key: string]: unknown }

// 处理 上报 deviceId 字段
export const handleLoganId = () => {
  const corporateNumber = Storage.get("CORPORATE_NUMBER")

  if (!corporateNumber) return "未知设备"

  // 登录方式
  const loginType = Storage.get("LOGINTYPE")

  // 默认账号登录，返回标识：企业号-账号
  if (loginType === "account") {
    const signupAccount = Storage.get("SIGNUP_ACCOUNT")

    if (signupAccount) return `${corporateNumber}-${signupAccount}`
  }

  // 手机登录，返回表示：企业号-手机号
  if (loginType === "phone") {
    const signupPhone = Storage.get("SIGNUP_PHONE")

    if (signupPhone) return `${corporateNumber}-${signupPhone}`
  }

  // 邮箱登录，返回表示：企业号-邮箱
  if (loginType === "email") {
    const signupEmail = Storage.get("SIGNUP_EMAIL")

    if (signupEmail) return `${corporateNumber}-${signupEmail}`
  }

  return `${corporateNumber}`
}

// 写入本地
export const handleWriteLog = (content: string, type: LOG_TYPE) => {
  Logan.log(content, type)
}

// 日志上报
export const handleReportLog = async (deviceId?: string) => {
  // 开发环境不进行日志上报
  if (import.meta.env.DEV) {
    return
  }

  // 获取当前日期
  const today = new Date()
  // 获取一天前的日期
  const yesterday = subDays(today, 1)
  // 设备ID
  const loganId = deviceId || handleLoganId()

  console.log("触发日志上报", loganId)
  // 日志上报
  const reportFun = async (reportUrl: string) => {
    return await Logan.report({
      reportUrl,
      deviceId: loganId,
      webSource: "PC",
      environment: navigator.userAgent,
      fromDayString: format(yesterday, "yyyy-MM-dd"),
      toDayString: format(today, "yyyy-MM-dd"),
      incrementalReport: true,
    })
  }

  // 触发上报
  const reportAssetRes = await reportFun(session.loganUrl)
  // 上报结果
  const isReportAssetFail = Object.values(reportAssetRes).some((r) => r.msg === ResultMsg.REPORT_LOG_FAIL)

  // 上传成功，输出提示
  if (!isReportAssetFail) {
    console.log("上报成功", reportAssetRes)

    return
  }

  console.log("上报失败", reportAssetRes)
}

// 需要计算耗时的内容添加替换上去
const disposeLogContent = (content: DisposeLogContentType) => {
  const regex = /start=(\d+)/
  const hasStartString = (str?: string) => {
    if (!str) return false

    return regex.test(str)
  }
  const makeDurationString = (str?: string) => {
    if (!isString(str)) return str

    return str.replace(regex, (_match: unknown, timestamp: string) => {
      const start = parseInt(timestamp)

      return `耗时: ${Date.now() - start}ms`
    })
  }

  if (isString(content) && hasStartString(content)) {
    return makeDurationString(content)
  }

  if (isObject(content) && hasStartString(content.attachContent)) {
    content.attachContent = makeDurationString(content.attachContent)

    return content
  }

  return content
}

// 处理日志
export const disposeLog = (title: string, content: DisposeLogContentType, logType: LOG_TYPE) => {
  const reportContent = {
    title,
    requestUrl: logType === LOG_TYPE.LONG_CONNECT ? Storage.get("wsUrl") : Storage.get(OssStorage.HTTP_NETWORK)?.http,
    content: disposeLogContent(content),
    companyNumber: Storage.get("CORPORATE_NUMBER") || "未获取到企业号",
    appVersion: getFullAppVersion(),
    deviceUuid: session.deviceUuid,
    deviceType: Storage.get("CPU") || "",
    userId: session.userId || "未知用户",
    puglicIp: session.publicIp,
    currentTime: format(Date.now(), "yyyy-MM-dd HH:mm:ss"),
  }

  // 写入日志
  handleWriteLog(JSON.stringify(reportContent), logType)
  logInfo(`[${reportContent.title}(${logType})]`, JSON.stringify(reportContent))
}

// 只记录日志，需要用户手动上报
export const delayLogReport = (title: string, content: DisposeLogContentType, logType: LOG_TYPE) => {
  disposeLog(title, content, logType)
}

// 立即上报日志
export const instantLogReport = (title: string, content: DisposeLogContentType, logType: LOG_TYPE) => {
  disposeLog(title, content, logType)

  if (timer) {
    clearTimeout(timer)
  }

  // 日志延时上报
  timer = setTimeout(() => {
    handleReportLog()
  }, 500)
}
