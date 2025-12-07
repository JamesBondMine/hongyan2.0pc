import React, { type ReactNode, type FC, useEffect } from "react"
import { useSelector } from "react-redux"
import { Outlet, useLocation } from "react-router-dom"

import { useNetworkStatus, useUnsetAllDialogs } from "~/hooks"
import { usePopupModel } from "~/StateManager"
import { RootState } from "~/store"
import { Grid } from "~/system"
import { useTheme } from "~/theme"
import { inElectron, setVisibleMaximizeBtn } from "~/utils"

import { SideBar, mobileFooterWhitelist } from "../SideBar"
import { TopBar } from "../TopBar"

import { useResizeHandler } from "./hooks/useResizeHandler"
import WebViewDom from "./WebViewDom"

interface LayoutProps {
  children?: ReactNode
}

const Layout: FC<LayoutProps> = ({ children }) => {
  const { isPlatformMobile } = useSelector((state: RootState) => state.app)

  const { theme } = useTheme()
  const location = useLocation()
  const unsetAllDialogs = useUnsetAllDialogs()
  // useNetworkStatus()

  const isShowMobileFooter = isPlatformMobile && mobileFooterWhitelist.includes(location.pathname)

  useEffect(() => {
    unsetAllDialogs()
  }, [location.pathname, isPlatformMobile])

  // 监听窗口变化
  useResizeHandler()

  // 显示窗口全屏按钮
  setVisibleMaximizeBtn(true)

  return (
    <Grid
      container
      flexDirection="column"
      flexWrap="nowrap"
      width="100%"
      height="100%"
      overflow="hidden"
      position="relative"
      sx={{
        background: theme.palette.appBackground,
        "& #layout-panel": {
          bgcolor: "common.background",
        },
        "& #layout-view": {
          bgcolor: "common.background",
        },
      }}
    >
      {/* 顶端栏 */}
      <Grid
        id="layout-top-bar"
        container
        height={44}
        p={8}
        data-webkit-app-region-drag={true}
        sx={
          inElectron
            ? {
                marginLeft:
                  "calc(var(--traffic-light-padding) * 2 + var(--traffic-light-gap) * 2 + var(--traffic-light-size) * 3)",
              }
            : undefined
        }
      >
        <TopBar />
      </Grid>
      <Grid container flexGrow={1} height={`calc(100vh - ${isShowMobileFooter ? 94 : 44}px)`} flexWrap="nowrap">
        {/* 侧边栏 */}
        <SideBar />
        <Grid container flexGrow={1} flexWrap="nowrap" width={"100%"} height={"100%"} position={"relative"}>
          {!isPlatformMobile && <QuickApplicationDialog />}
          {children || <Outlet />}
        </Grid>
      </Grid>
      {/*小屏且footer显示的情况，底部给于占位高度*/}
      {isShowMobileFooter && <Grid container height={50} />}
    </Grid>
  )
}

export default Layout

function QuickApplicationDialog() {
  const quickApplicationUrl = usePopupModel("openQuickApplicationUrl")

  if (!quickApplicationUrl?.url) return null

  return <WebViewDom key={quickApplicationUrl.url} url={quickApplicationUrl.url} isHide={!quickApplicationUrl.isShow} />
}
