import { isEqual } from "lodash"
import Storage from "store"

import { SystemConfigEnum } from "~/constant"
import { jsonParse } from "~/utils/common"
import { clearVisitedNodes } from "~/utils/service"
import { getOneSystemConfig, upsertOneSystemConfig } from "~/utils/systemConfig"

import { bizClient } from "./clients"

export type OptimalNodeItemType = {
  ipStr: string
  successNum: number
  consumeTime: number
  isSuccess: boolean
}

// 获取所有节点信息
async function getAllOptimalNodes(corporateNumber: string): Promise<OptimalNodeItemType[] | undefined> {
  const allNodes = Storage.get(SystemConfigEnum.OPTIMAL_NODE_LIST)

  if (allNodes) return allNodes

  const localNodes = await getOneSystemConfig(corporateNumber, SystemConfigEnum.OPTIMAL_NODE_LIST)

  if (localNodes) return jsonParse(localNodes)

  return
}

// 处理择优节点信息
function formateOptimalNode(oldNodeArr: OptimalNodeItemType[], newNodeArr: OptimalNodeItemType[]) {
  const merged = oldNodeArr.concat(newNodeArr).reduce((acc, curr) => {
    const existing = acc.find((item) => item.ipStr === curr.ipStr)

    if (existing) {
      existing.successNum += curr.successNum
      existing.consumeTime += curr.consumeTime
      existing.isSuccess = curr.isSuccess
    } else {
      acc.push({ ...curr })
    }

    return acc
  }, [] as OptimalNodeItemType[])

  return merged
}

// ping 循环请求
async function loopShortLink(corporateNumber: string, shortLinks: string[]) {
  // 每次 ping 请求前，清空上次访问记录
  clearVisitedNodes()

  const shortLinkPromises = shortLinks.map(async (ipStr: string) => {
    try {
      const res = await bizClient.system.pingNodeIsUsable(ipStr)

      return { ipStr, successNum: 1, consumeTime: res?.requestUseTime || 0, isSuccess: true }
    } catch (error: any) {
      // 收到响应，接口为正常
      if (error.response) {
        return { ipStr, successNum: 1, consumeTime: error?.requestUseTime || 0, isSuccess: true }
      }

      return { ipStr, successNum: 0, consumeTime: 0, isSuccess: false }
    }
  })

  try {
    // 循环请求所有
    const res = await Promise.allSettled(shortLinkPromises)
    // 合并请求结果
    const resValue = res.map((item: any) => item.value)

    // 暂不处理全部失败的情况，根据后续进行优化
    // 判断是否全部失败
    // const resValueSuccessArr = resValue.filter((item) => item.isSuccess)

    // 如果全部失败，重新拉取 oss 信息
    // if (!resValueSuccessArr.length) {
    //   // 清空本地数据
    //   clearOptimalNodes(corporateNumber)
    //   // 重新更新oss信息
    //   const decryptForwardInfo = await getOssConfig(corporateNumber, true)

    //   // 判断是否重新开启择优定时
    //   if (decryptForwardInfo.is_merge_version) {
    //     // 获取所有节点列表
    //     const allOrdersEndpoints = formatAndSortForwardInfo(decryptForwardInfo)
    //     // 所有节点信息
    //     const allIpList = allOrdersEndpoints?.flat()
    //     // 定时时间
    //     const intervalTime = decryptForwardInfo.ping_interval_second
    //     // 重新开启定时任务
    //     window.optimalNodeTimer = window.setTimeout(() => {
    //       startTimedTask(corporateNumber, allIpList, intervalTime)
    //     }, intervalTime * 1000)
    //   } else {
    //     // 关闭择优模块
    //     window.optimalNodeTimer && clearTimeout(window.optimalNodeTimer)
    //   }

    //   return
    // }

    // 获取本地存储信息
    const optimalNodeArr = await getAllOptimalNodes(corporateNumber)
    let mergeResult = resValue

    if (optimalNodeArr) {
      mergeResult = formateOptimalNode(optimalNodeArr, resValue)
    }

    // 缓存配置信息
    Storage.set(SystemConfigEnum.OPTIMAL_NODE_LIST, mergeResult)
    // 存入本地
    await upsertOneSystemConfig({
      loginNetwork: corporateNumber,
      configOption: SystemConfigEnum.OPTIMAL_NODE_LIST,
      configVal: JSON.stringify(mergeResult),
    })
  } catch (error: any) {
    console.log(error)
  }
}

// 开启定时任务 - 更新最优节点信息
async function startTimedTask(corporateNumber: string, ipList: string[], intervalTime: number) {
  closeOptimalNodeTask()

  await loopShortLink(corporateNumber, ipList)

  // 定时触发择优处理
  window.optimalNodeTimer = window.setTimeout(() => {
    startTimedTask(corporateNumber, ipList, intervalTime)
  }, intervalTime * 1000)
}

// 处理择优节点信息
export async function enableOptimalNodeTask(corporateNumber: string, allOrdersEndpoints: string[], intervalTime = 300) {
  // 获取本地数据
  const localNodes = await getAllOptimalNodes(corporateNumber)
  // 所有节点信息
  const allIpList = allOrdersEndpoints?.flat()

  // 判断是否清空本地数据
  if (localNodes) {
    // 本地缓存节点信息
    const localNodesIpArr = localNodes.map((node) => node.ipStr)

    // 节点信息变更，清空本地数据
    if (!isEqual(allIpList, localNodesIpArr)) {
      clearOptimalNodes(corporateNumber)
    } else {
      // 缓存配置信息
      Storage.set(SystemConfigEnum.OPTIMAL_NODE_LIST, localNodes)
    }
  }

  // 开启定时任务
  startTimedTask(corporateNumber, allIpList, intervalTime)
}

// 关闭节点择优定时任务
export function closeOptimalNodeTask() {
  if (window.optimalNodeTimer) {
    window.clearTimeout(window.optimalNodeTimer)
  }
}

// 清空本地节点信息
export async function clearOptimalNodes(corporateNumber?: string, isClearDB = true) {
  Storage.remove(SystemConfigEnum.OPTIMAL_NODE)
  Storage.remove(SystemConfigEnum.OPTIMAL_NODE_LIST)

  if (corporateNumber && isClearDB) {
    // 清空数据库
    await upsertOneSystemConfig({
      loginNetwork: corporateNumber,
      configOption: SystemConfigEnum.OPTIMAL_NODE_LIST,
      configVal: "",
    })
  }
}
