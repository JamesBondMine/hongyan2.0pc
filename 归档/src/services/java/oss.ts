import { groupBy } from "lodash"
import Storage from "store"

import { OssStorage } from "~/constant"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"
import { formateHeaderUrl } from "~/utils/service"

import { ossClient } from "./clients"

// 解密转发节点信息，根据 sort 排序，并格式化
export const formatAndSortForwardInfo = (decryptForwardInfo: any) => {
  const {
    endpoints: { http },
  } = decryptForwardInfo
  // 合并所有的地址信息
  const allIPObjArr = [...http.ipList, ...http.dnsList]
  // 按照 sort 属性进行分组
  const allIPGroupObj = groupBy(allIPObjArr, "sort")
  // 进行排序并转为数组
  const allIPSortObj = Object.keys(allIPGroupObj)
    .sort((a, b) => Number(a) - Number(b))
    .reduce((acc, key) => {
      acc[key] = allIPGroupObj[key]

      return acc
    }, {} as Record<string, any>)
  // 转换为数组结构
  const allIpList = Object.values(allIPSortObj).map((list) => list.map((item: any) => formateHeaderUrl(item.ip)))

  return allIpList
}

export const getThirdPartyOssConfig = () => {
  return ossClient.ossService.getThirdPartyOssConfig()
}

export const getSTSToken = async () => {
  try {
    const res = await ossClient.ossService.getSTSToken()

    if (res) {
      const { expiration } = res.credentials
      const timestamp = new Date(expiration).getTime()
      // 过期时间到之前20s重新请求
      const timeDiff = Math.max(timestamp - Date.now() - 20 * 1000, 20 * 1000)
      Storage.set(OssStorage.STS_CONFIG, res?.credentials)

      setTimeout(() => {
        getSTSToken()
      }, timeDiff)

      return true
    }

    delayLogReport(
      "获取STSToken失败",
      { attachContent: `获取STSToken失败 - 返回数据问题`, error: res },
      LOG_TYPE.SHORT_CONNECT,
    )

    return false
  } catch (e) {
    delayLogReport(
      "获取STSToken失败",
      { attachContent: `获取STSToken失败 - 接口请求失败`, error: e },
      LOG_TYPE.SHORT_CONNECT,
    )

    return false
  }
}
