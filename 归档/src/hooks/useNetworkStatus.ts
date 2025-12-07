import { useEffect, useRef, useState } from "react"

import { networkTipSlice, useAppDispatch } from "~/store"
/**
 * 监听网络异常
 *
 */
export const useNetworkStatus = () => {
  const dispatch = useAppDispatch()

  const dataElement = document.getElementById("onlineType")

  useEffect(() => {
    if (!document.getElementById("onlineType")) return

    const observer = new MutationObserver((mutationsList, observer) => {
      for (const mutation of mutationsList) {
        if (mutation.type === "childList" || mutation.type === "characterData") {
          // 节点数据发生变化时的处理逻辑
          dispatch(
            networkTipSlice.actions.updateStatus((dataElement as HTMLElement).innerText === "online" ? "on" : "off"),
          )
        }
      }
    })

    // 配置并启动 MutationObserver 来监听节点变化
    if (dataElement) {
      observer.observe(dataElement, { childList: true, characterData: true, subtree: true })
    }

    return () => {
      observer.disconnect()
    }
  }, [])

  return []
}
