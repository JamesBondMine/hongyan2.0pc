import { useEffect, useRef } from "react"
import Storage from "store"

import { fetchGroupActivityLevelRules } from "~/services/java/groups"

// 间隔 5 分钟
const TIMEOUT_INTERVAL = 5 * 60 * 1000

// 群活跃等级规则列表
export function useGroupActivityLevelRoles() {
  // 轮询获取
  const pollingTimeOut = useRef<number>()

  useEffect(() => {
    return clearPolling
  }, [])

  function clearPolling() {
    clearTimeout(pollingTimeOut.current)
  }

  async function getGroupActivityLevelRoles() {
    try {
      // 清除定时器
      clearPolling()
      // 请求数据
      const result = await fetchGroupActivityLevelRules()
      Storage.set("ACTIVITY_LEVEL_RULES", result)
    } catch (e) {
      console.log(e)
    } finally {
      const timeout = window.timeoutInterval || TIMEOUT_INTERVAL
      pollingTimeOut.current = window.setTimeout(getGroupActivityLevelRoles, timeout)
    }
  }

  return { getGroupActivityLevelRoles, clearPolling }
}
