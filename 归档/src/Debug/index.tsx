import { useKeyPress, useToggle } from "ahooks"
import { useCallback, useEffect } from "react"

import { Button } from "~/components"
import { useCurrentConversation, useCurrentUser, useSendMessage, useSettingState } from "~/hooks"
import type { AtMessageObject } from "~/proto"
import { Grid } from "~/system"

import { DemoToggleButton } from "./DemoToggleButton"

function DebugDom() {
  const [languageKey, setLanguageKey] = useSettingState("languageKey")
  const [themeMode, setThemeMode] = useSettingState("themeMode")

  const toggleLanguage = useCallback(
    () => setLanguageKey(languageKey === "zh-Hans" ? "en" : "zh-Hans"),
    [languageKey, setLanguageKey],
  )
  const toggleTheme = useCallback(
    () => setThemeMode(themeMode === "DARK" ? "LIGHT" : "DARK"),
    [themeMode, setThemeMode],
  )

  useKeyPress("alt.t", toggleTheme)
  useKeyPress("alt.l", toggleLanguage)

  const [showModal, { toggle: toggleModal, setLeft: hideModal }] = useToggle()

  const currentConversation = useCurrentConversation()
  const currentUser = useCurrentUser()
  const sendMessage = useSendMessage()
  const onClickAtMyself = useCallback(() => {
    if (!currentConversation || !currentUser) {
      return
    }

    const messageObject: AtMessageObject = {
      type: "AT",
      body: {
        content: `测试 \v${currentUser.id}\v 的消息`,
        atRecord: { [currentUser.id]: currentUser.nickname },
      },
    }
    sendMessage(currentConversation.type, currentConversation.targetId, messageObject)
  }, [currentConversation, currentUser, sendMessage])

  const onDatabaseDestroy = useCallback(() => {
    location.reload()
  }, [])

  // ==================== 崩溃测试功能 ====================
  // 测试：死循环导致渲染进程无响应
  const onTestInfiniteLoop = useCallback(() => {
    const confirmTest = window.confirm(
      "警告：此操作将导致应用无响应！\n\n将会执行一个死循环，应用会卡死。\n请确认是否继续测试？",
    )

    if (!confirmTest) {
      return
    }

    // 发送测试开始日志
    window.__ELECTRON_CONTEXT_BRIDGE__?.testCrash?.("infinite-loop")
    window.__ELECTRON_CONTEXT_SYSTEM_LOGS__?.logInfo?.(["[CrashTest]", "开始测试死循环..."])

    // 执行死循环（会导致渲染进程无响应）
    console.log("开始执行死循环...")
    // let i = 0
    // while (true) {
    //   i++
    //   // 永不退出的循环
    // }
  }, [])

  // 测试：抛出未捕获的错误
  const onTestUncaughtError = useCallback(() => {
    window.__ELECTRON_CONTEXT_BRIDGE__?.testCrash?.("uncaught-error")
    window.__ELECTRON_CONTEXT_SYSTEM_LOGS__?.logError?.(["[CrashTest]", "测试抛出未捕获错误"])

    // 延迟执行以便日志先发送
    setTimeout(() => {
      throw new Error("测试：这是一个未捕获的错误，用于测试崩溃日志记录")
    }, 100)
  }, [])

  // 测试：Promise rejection
  const onTestUnhandledRejection = useCallback(() => {
    window.__ELECTRON_CONTEXT_BRIDGE__?.testCrash?.("unhandled-rejection")
    window.__ELECTRON_CONTEXT_SYSTEM_LOGS__?.logError?.(["[CrashTest]", "测试未处理的 Promise rejection"])

    // 延迟执行
    setTimeout(() => {
      Promise.reject(new Error("测试：这是一个未处理的 Promise rejection"))
    }, 100)
  }, [])

  // 测试：内存溢出（创建大量对象）
  const onTestMemoryOverflow = useCallback(() => {
    const confirmTest = window.confirm(
      "警告：此操作可能导致应用崩溃！\n\n将会尝试耗尽内存，可能导致应用崩溃。\n请确认是否继续测试？",
    )

    if (!confirmTest) {
      return
    }

    window.__ELECTRON_CONTEXT_BRIDGE__?.testCrash?.("memory-overflow")
    window.__ELECTRON_CONTEXT_SYSTEM_LOGS__?.logError?.(["[CrashTest]", "测试内存溢出"])

    // 延迟执行
    setTimeout(() => {
      const bigArray: any[] = []
      try {
        // while (true) {
        //   // 持续创建大对象直到内存溢出
        //   bigArray.push(new Array(1000000).fill("test data"))
        // }
      } catch (error) {
        console.error("内存溢出测试捕获到错误:", error)
        window.__ELECTRON_CONTEXT_BRIDGE__?.sendRendererError?.({
          testType: "memory-overflow",
          error: String(error),
          message: "内存溢出测试",
        })
      }
    }, 100)
  }, [])

  // 测试：正常错误记录
  const onTestNormalError = useCallback(() => {
    window.__ELECTRON_CONTEXT_SYSTEM_LOGS__?.logError?.(["[Test]", "这是一条测试错误日志", { testData: "测试数据" }])
    window.__ELECTRON_CONTEXT_SYSTEM_LOGS__?.logInfo?.(["[Test]", "这是一条测试信息日志"])
    alert("日志已记录，请查看日志文件")
  }, [])

  // 监听崩溃测试开始事件
  useEffect(() => {
    window.__ELECTRON_CONTEXT_BRIDGE__?.onCrashTestStarted?.((data: any) => {
      console.log("崩溃测试已开始:", data)
    })
  }, [])

  // 全局错误捕获
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      window.__ELECTRON_CONTEXT_BRIDGE__?.sendRendererError?.({
        type: "error",
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error?.stack || String(event.error),
      })
    }

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      window.__ELECTRON_CONTEXT_BRIDGE__?.sendRendererError?.({
        type: "unhandledRejection",
        reason: String(event.reason),
        promise: "Promise rejection",
      })
    }

    window.addEventListener("error", handleError)
    window.addEventListener("unhandledrejection", handleUnhandledRejection)

    return () => {
      window.removeEventListener("error", handleError)
      window.removeEventListener("unhandledrejection", handleUnhandledRejection)
    }
  }, [])
  // ==================== 崩溃测试功能结束 ====================

  return (
    <Grid
      container
      alignItems="center"
      justifyContent="space-between"
      p={12}
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        background: "#ffa",
        "& #layout-panel": {
          bgcolor: "common.background",
        },
        "& #layout-view": {
          bgcolor: "common.background",
        },
        "& ::-webkit-scrollbar": {
          width: 6,
        },
        "& ::-webkit-scrollbar-thumb": {
          bgcolor: "scrollbar.backgroundThumb",
          borderRadius: 3,
        },
      }}
    >
      <Grid container alignItems="center" gap={16}>
        <Grid>调试工具栏</Grid>
      </Grid>
      <Grid container alignItems="center" gap={16} flexWrap="wrap">
        {/*<DemoToggleButton state={showModal} truthyValue="关闭弹窗" falsyValue="打开弹窗" onClick={toggleModal} />*/}
        {/*<Button color="PRIMARY" onClick={onClickAtMyself}>*/}
        {/*  发送 @我自己 消息*/}
        {/*</Button>*/}
        {/*<Button color="SECONDARY" sx={{ color: "error.main" }} onClick={onDatabaseDestroy}>*/}
        {/*  删库跑路*/}
        {/*</Button>*/}

        {/* 崩溃测试按钮 */}
        <Grid container alignItems="center" gap={8} flexWrap="wrap">
          <Grid sx={{ fontSize: 12, fontWeight: "bold", color: "error.main" }}>崩溃测试:</Grid>
          <Button
            color="SECONDARY"
            sx={{ color: "warning.main", fontSize: 12, padding: "4px 8px" }}
            onClick={onTestNormalError}
          >
            普通日志
          </Button>
          <Button
            color="SECONDARY"
            sx={{ color: "error.main", fontSize: 12, padding: "4px 8px" }}
            onClick={onTestUncaughtError}
          >
            未捕获错误
          </Button>
          <Button
            color="SECONDARY"
            sx={{ color: "error.main", fontSize: 12, padding: "4px 8px" }}
            onClick={onTestUnhandledRejection}
          >
            Promise错误
          </Button>
          <Button
            color="SECONDARY"
            sx={{ color: "error.dark", fontSize: 12, padding: "4px 8px" }}
            onClick={onTestInfiniteLoop}
          >
            死循环(慎点)
          </Button>
          <Button
            color="SECONDARY"
            sx={{ color: "error.dark", fontSize: 12, padding: "4px 8px" }}
            onClick={onTestMemoryOverflow}
          >
            内存溢出
          </Button>
        </Grid>
      </Grid>
    </Grid>
  )
}

export const Debug: React.FC = () => {
  const [displayDebugToolbar, { toggle: toggleDebugToolbar }] = useToggle(false)

  // 绑定 F9 快捷键来切换调试工具栏
  useKeyPress("f9", toggleDebugToolbar)

  if (!displayDebugToolbar) {
    return null
  }

  return <DebugDom />
}
