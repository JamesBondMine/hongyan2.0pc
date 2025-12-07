import { useEffect } from "react"
// import { BrowserRouter, HashRouter, Route } from "react-router-dom"
import Storage from "store"

import { cacheNetworkConfig } from "~/services/java/navigation-service/cacheFallbackEndpoints"
import { getLocalConfig } from "~/utils/getSystemConfig"
import { updateStorageDeviceUuid } from "~/utils/systemConfig"

import Logo from "../public/logo.svg"

import { OssStorage } from "./constant"
import { useCurrentUser } from "./hooks"
import { Router } from "./router/router"
import { fetchPublicNetwork } from "./services/java/ip"
import { getInitData, makeFileUrl, openLoginAndUserConfigDB } from "./utils"
import { isElectronEnvironment } from "./utils/electron"

// const Router = import.meta.env.DEV ? BrowserRouter : HashRouter

/**
 * 设置网页图标
 * @param {string} url 图标的URL
 */
const setFavicon = (url: string) => {
  const link: HTMLLinkElement = document.querySelector("link[rel*='icon']") || document.createElement("link")
  link.type = "image/png"
  link.rel = "icon"
  link.href = url

  document.getElementsByTagName("head")[0].appendChild(link)
}

openLoginAndUserConfigDB()

/**
 * 主页面组件
 * @returns {JSX.Element} 主页面组件的 JSX 元素
 */
export const Index = () => {
  useEffect(() => {
    if (isElectronEnvironment) {
      const initData = getInitData()
      const { projectLogo, projectName } = initData || {}

      const logoUrl = initData ? makeFileUrl(projectLogo) : Logo
      setFavicon(logoUrl)
    }
  }, [Storage.get(OssStorage.HTTP_NETWORK)])

  const { username = "" } = useCurrentUser() || {}

  useEffect(() => {
    if (username) {
      // 用户名/手机号/邮箱/账号
      document.title = `${username}`
    }
  }, [username])

  // 初始化公网 IP
  const fetchPublicIp = () => {
    // 获取当前公网IP
    fetchPublicNetwork().then((res) => {
      if (res) {
        Storage.set("publicIp", res)
      }
    })
  }

  // 获取自定义配置放入全局
  const fetchPublicConfig = () => {
    getLocalConfig().then((config) => {
      Object.keys(config).forEach((key) => {
        // @ts-ignore
        window[key] = config[key]
      })
    })
  }

  useEffect(() => {
    document.onmouseup = (e) => {
      if (e.button === 3) {
        e.preventDefault() //阻止鼠标侧键的 回退键
      }
    }

    // 获取设备ID
    updateStorageDeviceUuid()
    // 获取公网Ip
    fetchPublicIp()
    // 获取自定义配置
    fetchPublicConfig()
    // 缓存代码中的链路配置
    cacheNetworkConfig()
    // 监听网络变化
    window.addEventListener("online", fetchPublicIp)

    return () => {
      window.removeEventListener("online", fetchPublicIp)
    }
  }, [])

  return <Router />

  // return (
  //   <Router>
  //     <Routes />
  //   </Router>
  // )
}
