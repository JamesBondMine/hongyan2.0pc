import { isObject, isString } from "lodash"
import Logan from "logan-web-vite"
import { ResultMsg } from "logan-web-vite/build/interface"

import { session } from "~/session"

import { handleLoganId } from "./logUpload"

// export enum LOG_TYPE {
//   CUSTOM,
//   CRASH,
//   LONG_CONNECT,
//   SHORT_CONNECT,
// }
type LogReportContent =
  | string
  | {
      attachContent?: string
      [key: string]: unknown
    }
// Logan.initConfig({
//   errorHandler: function (e) {
//     console.log("日志写入异常", JSON.stringify(e))
//   },
//   succHandler: function (logItem) {
//     console.log("日志写入成功:", JSON.stringify(logItem))
//   },
// })
function timeFormat2Day(date: Date) {
  const Y = date.getFullYear()
  const M = date.getMonth() + 1
  const D = date.getDate()

  return Y + "-" + (M < 10 ? "0" + M : M) + "-" + (D < 10 ? "0" + D : D)
}

// 把日志写入本地
export const writeLog = (content: string, type: number) => {
  Logan.log(content, type)
}

/**
 * 日志上报
 * @param deviceId
 */
export const loganWebFun = async (deviceId?: string): Promise<any> => {
  const now = new Date()
  const sevenDaysAgo = new Date(+now - 1 * 24 * 3600 * 1000)
  const loganId = deviceId || handleLoganId()

  // 日志服务加速服务上报
  const loganReportFun = async (reportUrl: string) => {
    // 日志服务加速服务上报
    return await Logan.report({
      reportUrl,
      deviceId: loganId,
      webSource: "PC",
      environment: navigator.userAgent,
      fromDayString: timeFormat2Day(sevenDaysAgo),
      toDayString: timeFormat2Day(now),
      incrementalReport: true,
    })
  }

  // 资源服务器上报
  const reportAssetRes = await loganReportFun(session.loganUrl)
  // 资源服务器结果
  const isReportAssetFail = Object.values(reportAssetRes).some((r) => r.msg === ResultMsg.REPORT_LOG_FAIL)

  // 上传成功，输出提示
  if (!isReportAssetFail) {
    console.log("上报成功", reportAssetRes)

    return
  }

  console.log("上报失败", reportAssetRes)

  // 上传失败，使用加速服务器重试
  // const reportCDNRes = await loganReportFun("https://logan.hcfxz.cn/logan-web/logan/upload.json")
  // 资源服务器结果
  // const isReportCDNFail = Object.values(reportCDNRes).some((r) => r.msg === ResultMsg.REPORT_LOG_FAIL)

  // if (!isReportCDNFail) {
  //   console.log("上报成功", reportCDNRes)

  //   return
  // }

  // console.log("上报失败", reportCDNRes)

  // try {
  //   const res = await Logan.report({
  //     reportUrl: "https://logan.goodim.cc/logan-web/logan/web/upload.json",
  //     deviceId: loganId,
  //     webSource: "PC",
  //     environment: navigator.userAgent,
  //     fromDayString: timeFormat2Day(sevenDaysAgo),
  //     toDayString: timeFormat2Day(now),
  //     incrementalReport: true,
  //   })
  //   console.log("资源服务器上报成功", res)
  // } catch (e) {
  //   console.log("资源服务器上报异常", JSON.stringify(e))

  //   // 日志服务加速服务上报
  //   Logan.report({
  //     reportUrl: "https://logan.hcfxz.cn/logan-web/logan/upload.json",
  //     deviceId: loganId,
  //     webSource: "PC",
  //     environment: navigator.userAgent,
  //     fromDayString: timeFormat2Day(sevenDaysAgo),
  //     toDayString: timeFormat2Day(now),
  //     incrementalReport: true,
  //   })
  //     .then((res) => {
  //       console.log("加速服务器上报成功", res)
  //     })
  //     .catch((err) => {
  //       console.log("加速服务器上报异常", JSON.stringify(err))
  //     })
  // }
}

/**
 * 1.需要计算耗时的内容添加替换上去
 * 2.未实现：content里面的其他数据格式化为JSON String？？？(需要考虑下是否有必要实现)
 * @param content
 */
const cookLogContent = (content: LogReportContent) => {
  const regex = /start=(\d+)/
  const hasStartString = (str?: string) => {
    if (!str) {
      return false
    }

    return regex.test(str)
  }
  const makeDurationString = (str?: string) => {
    if (!isString(str)) {
      return str
    }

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

// export const logReport = curryRight(
//   (title: string, content: LogReportContent, logType: LOG_TYPE, isPush: boolean, deviceId: string) => {
//     const reportContent = {
//       path: location.href,
//       deviceId: session.deviceUuid,
//       deviceType: Storage.get("CPU") || "",
//       timer: new Date().getTime(),
//       userId: session.userId || "未知用户",
//       appVersion: getFullAppVersion(),
//       title,
//       zitd: session.lineId || "",
//       content: cookLogContent(content),
//       companyNumber: Storage.get("CORPORATE_NUMBER") || "未获取到企业号",
//     }
//
//     handleWriteLog(JSON.stringify(reportContent), logType)
//
//     // console.log(`日志来了: ${isPush ? "及时上传" : "延迟上传"}`)
//     // console.log(title, reportContent)
//
//     if (isPush) loganWebFun(deviceId)
//   },
// )
// export const delayLogReport = logReport(false, "")
// export const instantLogReport = logReport(true, "")

//  以下是针对Promise日志记录AOP implement
// export const logReportRejectedAOP = curryRight(
//   <T>(error: T, title: string, attachContent: string, logType: LOG_TYPE): Promise<T> => {
//     instantLogReport(title, { attachContent, error }, logType)
//
//     return Promise.reject(error)
//   },
// )

// export const logReportResolvedAOP = curryRight(
//   <T = unknown>(data: T, title: string, attachContent: string, logType: LOG_TYPE): Promise<T> => {
//     instantLogReport(title, { attachContent, data }, logType)
//
//     return Promise.resolve(data)
//   },
// )
// export const logReportAttachDurTimeAOP = curryRight(
//   <T = unknown>(promise: Promise<T>, title: string, attachContent: string, logType: LOG_TYPE): Promise<T> => {
//     const start = Date.now()
//
//     return promise.then(logReportResolvedAOP(title, attachContent + ` start=${start}`, logType))
//   },
// )
