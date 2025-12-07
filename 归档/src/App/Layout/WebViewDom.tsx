import React, { CSSProperties, useEffect } from "react"

import { ReactComponent as BackIcon } from "~/components/assets/back.svg"
import { ReactComponent as CloseIcon } from "~/components/assets/icon-close1.svg"
import { ReactComponent as RefreshIcon } from "~/components/assets/icon-refresh.svg"
import { openQuickApplication } from "~/StateManager/Popup/processor"
import { Box, Grid } from "~/system"

type WebViewDomProps = {
  url: string
  isHide?: boolean
  isClose?: boolean
  containerStyle?: CSSProperties
  headStyle?: CSSProperties
}
function WebViewDom(props: WebViewDomProps) {
  const { url, isHide, isClose = true, containerStyle, headStyle } = props

  useEffect(() => {
    navigateURL(url)

    const webview: HTMLWebViewElement | null = document.getElementById("myFrameId")
    // function openDevTools() {
    //   // @ts-ignore
    //   webview.openDevTools()
    // }

    if (webview) {
      // @ts-ignore
      webview.addEventListener("will-navigate", navigateURL)
      // webview.addEventListener("dom-ready", openDevTools)

      return () => {
        // @ts-ignore
        webview.removeEventListener("will-navigate", navigateURL)
        // webview.removeEventListener("dom-ready", openDevTools)
      }
    }
  }, [])
  function navigateURL(url: string) {
    console.log("WebView", url)
  }

  // 关闭
  function close() {
    openQuickApplication()
  }

  // 刷新 无法解决跨域问题，所以不在增加操作
  function refresh() {
    const webview: HTMLWebViewElement | null = document.getElementById("myFrameId")
    // @ts-ignore
    webview?.reload?.()
  }

  // 上一页
  function back() {
    const webview = document.getElementById("myFrameId")
    // @ts-ignore
    webview?.goBack?.()
  }
  const iframeButStyle = {
    width: 20,
    height: 20,
    cursor: "pointer",
  }

  return (
    <Grid
      container
      direction="column"
      flexWrap={"nowrap"}
      flexGrow={1}
      sx={{
        position: "absolute",
        width: "100%",
        height: "100%",
        display: isHide ? "none" : "flex",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: "auto",
        backgroundColor: "common.background",
        borderTopLeftRadius: 10,

        zIndex: 3,
        ...containerStyle,
      }}
    >
      <Box
        component={"div"}
        sx={{
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          px: 20,
          height: 44,
          backgroundColor: "common.backgroundSelected",
          ...headStyle,
        }}
      >
        <Grid gap={6}>
          <BackIcon style={{ ...iframeButStyle, marginRight: 12 }} onClick={back} />
          <RefreshIcon style={iframeButStyle} onClick={refresh} />
        </Grid>
        <Box hidden={!isClose} onClick={close}>
          <CloseIcon style={iframeButStyle} />
        </Box>
      </Box>

      {/* @ts-ignore */}
      <webview
        src={url}
        id={"myFrameId"}
        {...{ allowpopups: "true" }}
        style={{
          width: "100%",
          border: "none",
          flexGrow: 1,
          overflow: "auto",
        }}
      />
    </Grid>
  )
}

export default WebViewDom
