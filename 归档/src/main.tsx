import "~/index.css"
import { GlobalStyles } from "@mui/system"
import React from "react"
import { createRoot } from "react-dom/client"
import { ErrorBoundary } from "react-error-boundary"
import { Provider as StoreProvider } from "react-redux"

import { Debug } from "~/Debug"
import { i18nInit } from "~/i18n"
import { ConversationProvider } from "~/Provider/ConversationProvider"
import { store } from "~/store"
import { ThemeProvider } from "~/theme"
import { WebSocketProvider } from "~/websocket"

import { ErrorFallbackComponent } from "./Debug/ErrorFallbackComponent"
import { CustomLinkProvider } from "./Provider/CustomLinkProvider"
import { initSentryMonitor } from "./sentry"
import { initMainProcessErrorReporter } from "./services/sentryReporter"

import { Index } from "."
import "virtual:svg-icons-register"

const rootContainer = document.getElementById("root")
initSentryMonitor()
// 初始化主进程错误监听器（用于接收主进程崩溃信息并上报到 Sentry）
initMainProcessErrorReporter()

if (!rootContainer) {
  throw new Error("root container not found")
}

i18nInit().then(() => {
  createRoot(rootContainer).render(
    <ErrorBoundary FallbackComponent={ErrorFallbackComponent}>
      <StoreProvider store={store}>
        <ThemeProvider>
          <GlobalStyles
            styles={(theme) => ({
              "*::-webkit-scrollbar": {
                height: "6px",
                width: "8px",
              },

              "*::-webkit-scrollbar-thumb": {
                background: theme.palette.mode === "light" ? "rgba(0, 0, 0, 0.15)" : "rgb(106, 106, 106)",
                borderRadius: "4px",
              },

              "*::-webkit-scrollbar-thumb:hover": {
                backgroundColor: theme.palette.mode === "light" ? "#b6b7b9" : "#b1b1b1",
              },
            })}
          />
          <ConversationProvider>
            {/* <ZeGoProvider>  */}
            <WebSocketProvider>
              <CustomLinkProvider>
                <Index />
                <Debug />
              </CustomLinkProvider>
            </WebSocketProvider>
            {/* </ZeGoProvider> */}
          </ConversationProvider>
        </ThemeProvider>
      </StoreProvider>
    </ErrorBoundary>,
  )
})
