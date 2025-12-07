import { useWebSocket } from "ahooks"
import { ReadyState } from "ahooks/lib/useWebSocket"
import { format } from "date-fns"
import { useCallback, useEffect, useState } from "react"
import Storage from "store"

import { OssStorage } from "~/constant"
import { useSetGroupingsUser } from "~/hooks"
import { dispatchServerEvents } from "~/proto"
import { IMMessage } from "~/proto/im_message"
import { bizClient } from "~/services/java/clients"
import { UnifiedNavigationService } from "~/services/java/netWorkLink"
import { session } from "~/session"
import { initLoadConversation, loadGroupList } from "~/StateManager"
import { networkTipSlice, useAppDispatch } from "~/store"
import { customDispatchEvent, customEvents } from "~/utils"
import { mountWebSocketSendMessage } from "~/utils/handleMessageRead"
import { instantLogReport, LOG_TYPE } from "~/utils/logUpload"
import { useCurrentUserRoleConfig } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { logMessage } from "./debug"
import {
  useAuthHandler,
  useGroupEventHandler,
  useInvitationHandler,
  useMessageHandler,
  usePingHandler,
  useSystemHandler,
} from "./hooks"
import { useCustomEventHandler } from "./hooks/useCustomEventHandler"
import { WebSocketContext } from "./WebSocketContext"

// TODO: 之后将 Context / Provider / hook 合并到 provider.ts

const RECONNECT_INTERVAL = 10000 // 初始重连间隔（10秒）

// 重连次数
let reconnectCount = 0
let reconnectTimer = 0
/**
 * WebSocket Provider
 *
 * @param props WebSocket Provider 属性
 * @returns WebSocket Provider 节点
 */
export const WebSocketProvider: React.FC<{
  children: React.ReactNode
}> = ({ children }) => {
  // 使用 state 来管理 tcp 地址，使其能够动态更新
  const [tcp, setTcp] = useState<string | undefined>(Storage.get(OssStorage.HTTP_NETWORK)?.tcp)
  const dispatch = useAppDispatch()

  function reConnect() {
    // 只要token存在，ws将永不停息，定时器开启前将手动关闭下
    window.clearTimeout(reconnectTimer)

    // 重连策略
    //   重连间隔按照2的指数依次递增，重连间隔的计算公式如下：
    //   重连间隔（单位：秒）= Math.pow(2, (n-1)%6)
    //   上述公式中的n表示的是当前是第几次重连
    const timeout = Math.pow(2, (++reconnectCount - 1) % 6) * 1000
    console.log({ timeout })

    reconnectTimer = window.setTimeout(async () => {
      // 每次重连前都要通过竞速来获取当前可用（质量较好）的节点
      try {
        await UnifiedNavigationService.reconnect()
        // 竞速成功后，tcp 地址可能已经更新，通过事件机制自动更新
        console.log("重连竞速成功，等待网络配置更新...")
      } catch (error) {
        // websocket 重连获取竞速信息失败
        instantLogReport(
          "长连接触发重连 - 竞速失败",
          {
            attachContent: `当前长连接地址: ${tcp}，socket状态: ${readyState}`,
            reason: JSON.stringify(error),
            account: Storage.get("SIGNUP_ACCOUNT"),
          },
          LOG_TYPE.LONG_CONNECT,
        )
      }
      // 无论竞速是否成功，都尝试连接（可能使用之前的配置）
      connect()
    }, timeout)
  }

  const webSocketClose = (event?: WebSocketEventMap["close"]) => {
    disconnect() // ? 为什么要在断开事件 里调用断开函数
    clearPolling()

    // 只有在有 token 且不是手动退出的情况下才重连
    if (session.token && event) {
      instantLogReport(
        "长连接触发重连",
        {
          attachContent: `当前长连接地址: ${tcp}\n socket状态: ${readyState}`,
          reason: event.reason,
          event: event,
        },
        LOG_TYPE.LONG_CONNECT,
      )
      reConnect()
    }

    dispatch(networkTipSlice.actions.updateLongStatus("off"))
  }

  const {
    webSocketIns,
    readyState,
    connect,
    disconnect,
    sendMessage: sendMessageImpl,
  } = useWebSocket(tcp || "", {
    manual: true,
    reconnectInterval: RECONNECT_INTERVAL, //? 重复?
    onMessage,
    onError() {
      console.error(format(new Date(), "mm分ss秒"), "onError ")
    },
    onClose: async (event: WebSocketEventMap["close"]) => {
      try {
        // 先调用接口进行鉴权
        await bizClient.user.userInfo(session.userId)
      } finally {
        webSocketClose(event)
      }
    },
    onOpen: () => {
      console.log(format(new Date(), "mm分ss秒"), "useWebSocket onOpen: ws已连接", tcp)
      instantLogReport(
        "长链接连接成功",
        { attachContent: `当前长连接地址: ${tcp}\n socket状态: ${readyState}` },
        LOG_TYPE.LONG_CONNECT,
      )

      window.clearTimeout(reconnectTimer)
      reconnectCount = 0

      dispatch(networkTipSlice.actions.updateLongStatus("on"))
    },
  })

  // 关闭 WebSocket 连接，将会自动重连
  const disconnectWrap = useCallback(() => {
    console.error("手动调用disconnect关闭链接")
    const currentWebSocketIns = webSocketIns

    disconnect()

    const timer = setTimeout(() => {
      // 执行disconnect后，如状态一直处于Closing，则不通过监听websocket触发close程序，且不触发重连操作
      if (currentWebSocketIns?.readyState === ReadyState.Closing) {
        webSocketClose()
      }

      clearTimeout(timer)
    }, 1000)
  }, [webSocketIns, disconnect])

  // 监听网络配置更新事件
  useEffect(() => {
    const handleNetworkUpdate = () => {
      const newTcp = Storage.get(OssStorage.HTTP_NETWORK)?.tcp
      console.log("网络配置更新，新的 TCP 地址：", newTcp)
      setTcp(newTcp)
    }

    window.addEventListener(customEvents.UPDATE_HTTP, handleNetworkUpdate)

    return () => {
      window.removeEventListener(customEvents.UPDATE_HTTP, handleNetworkUpdate)
    }
  }, []) // 移除 disconnectWrap 依赖，因为这个 effect 只需要监听网络配置更新

  // 单独处理 online/offline 事件监听
  useEffect(() => {
    window.addEventListener("online", connect)
    window.addEventListener("offline", disconnectWrap)

    return () => {
      window.removeEventListener("online", connect)
      window.removeEventListener("offline", disconnectWrap)
    }
  }, [connect, disconnectWrap])

  // 当 tcp 地址变化时，需要重新建立连接
  useEffect(() => {
    if (tcp && session.token && readyState === ReadyState.Open) {
      console.log("TCP 地址发生变化，重新建立 WebSocket 连接")
      disconnectWrap()
    }
  }, [tcp])

  useEffect(() => {
    if (session.token) {
      if (readyState === ReadyState.Closed) {
        // 初始化时，连接状态为断开，此情况需要建立第一次连接，从此之后关闭状态，将自动启动连接，除非token 丢失
        connect()

        return
      }

      authenticate()

      // 更换token 不需要对长链接进行操作，发送消息时只需使用最新的token就行
      return
    } else {
      if (readyState !== ReadyState.Closed) {
        console.log(
          "ws准备关闭",
          `token: ${session.token},readyState:${readyState},0:Connecting,1:Open,2:Closing3:Closed`,
        )

        disconnectWrap()
      }
    }
  }, [session.token])
  // 设置当前用户是否已认证，同时更新引用
  const [authenticated, setAuthenticated] = useState<boolean>(false)

  // 发送消息，可选择跳过认证
  const sendMessage = useCallback(
    (payload: Uint8Array, payloadObject: IMMessage, skipAuthenticate = false) => {
      // 未登录时忽略消息发送
      if (!skipAuthenticate && !authenticated) {
        return
      }

      // console.log("payload", payloadObject)

      logMessage("发", payloadObject)

      try {
        readyState === ReadyState.Open && sendMessageImpl(payload)
      } catch (e) {
        console.error(e)
      }
    },
    [authenticated, readyState, sendMessageImpl],
  )

  // 消息已读 需要走长链接 发送,将
  mountWebSocketSendMessage(sendMessage)

  const { getCurrentRoleConfig, clearPolling } = useCurrentUserRoleConfig()

  // 监听关闭 WebSocket 事件（用于退出登录时强制关闭连接）
  useEffect(() => {
    const handleCloseWebSocket = () => {
      console.log("收到关闭 WebSocket 事件，强制断开连接并清理重连定时器")
      // 清理重连定时器，防止自动重连
      window.clearTimeout(reconnectTimer)
      reconnectCount = 0
      // 清理轮询
      clearPolling()

      // 强制断开连接，不触发重连逻辑
      if (webSocketIns && webSocketIns.readyState !== ReadyState.Closed) {
        // 直接关闭 WebSocket 连接，不通过 disconnect() 以避免触发 onClose 事件
        webSocketIns.close()
      }

      // 更新网络状态
      dispatch(networkTipSlice.actions.updateLongStatus("off"))
    }

    window.addEventListener(customEvents.CLOSE_WEBSOCKET, handleCloseWebSocket)

    return () => {
      window.removeEventListener(customEvents.CLOSE_WEBSOCKET, handleCloseWebSocket)
    }
  }, [webSocketIns, clearPolling, dispatch])

  // 加载 WebSocket handlers
  const { authenticate, handleAuthResponse } = useAuthHandler(sendMessage, setAuthenticated, webSocketAuthSuccess)
  const { handleGroupEvent } = useGroupEventHandler()
  const { handleCustomEvent } = useCustomEventHandler()
  const { handleInvitationAccepted, handleInvitationReceived } = useInvitationHandler()
  const setGroupingsUser = useSetGroupingsUser()
  const { handleForbiddenUser, handleUpdateTranslateConfig, handleonClearMessageConfig } = useSystemHandler()
  const { handlePingResponse, initiatingAPingRequest } = usePingHandler(authenticated, sendMessage, disconnectWrap)

  const {
    enqueueSendFileMessage,
    handleMessageResponse,
    handleReceiveMessageRequest,
    handleSendMessageError,
    handleMessageRead,
    handleUpdateMessageRead,
    handleUpdateRemarks,
    handleUpdateonLineStatus,
    handleUpdateAccountStatus,
    handleReceiveNetCallMessage,
    handleClearAllUnReadNum,
  } = useMessageHandler(sendMessage, readyState, initiatingAPingRequest)

  useEffect(() => {
    console.log(
      format(new Date(), "mm分ss秒"),
      "...CHANGE...readyState",
      ["Connecting", "Open", "Closing", "Closed"][readyState],
    )

    // 每次重连成功后必须确保向服务端发送IMAuthMessage
    setAuthenticated(false)

    if (readyState === ReadyState.Open) {
      authenticate()
    }
  }, [readyState])

  // 反序列化和分发 WebSocket 事件
  async function onMessage(message: WebSocketEventMap["message"]) {
    // console.log(format(new Date(), "mm分ss秒"), "onMessage")

    if (!(message?.data instanceof Blob)) {
      return
    }

    const { data } = message as MessageEvent<Blob>
    const arrayBuffer = await data.arrayBuffer()
    const payload = new Uint8Array(arrayBuffer)

    dispatchServerEvents(
      {
        onAuthResponse: handleAuthResponse,
        onGroupEvent: handleGroupEvent,
        onPingResponse: handlePingResponse,
        onInvitationAccepted: handleInvitationAccepted,
        onUpdateUserRoleConfig: getCurrentRoleConfig,
        onInvitationReceived: handleInvitationReceived,
        onMessageResponse: handleMessageResponse,
        onReceiveMessageRequest: handleReceiveMessageRequest,
        onSendMessageError: handleSendMessageError,
        onMessageRead: handleMessageRead,
        onCustomEvent: handleCustomEvent,
        onUpdateMessageRead: handleUpdateMessageRead,
        onUpdateRemarks: handleUpdateRemarks,
        onUpdateonLineStatus: handleUpdateonLineStatus,
        onUpdateAccountStatus: handleUpdateAccountStatus,
        onUserGroupingUserEvent: setGroupingsUser,
        onReceiveNetCallMessage: handleReceiveNetCallMessage,
        onForbiddenUser: handleForbiddenUser,
        onUpdateTranslateConfig: handleUpdateTranslateConfig,
        onClearMessageConfig: handleonClearMessageConfig,
        onClearAllUnReadNum: handleClearAllUnReadNum,
      },
      payload,
    )
  }

  // 长链接鉴权，身份认证成功后运行，进行数据同步
  function webSocketAuthSuccess() {
    getCurrentRoleConfig()
    loadGroupList({})
    initLoadConversation()
    customDispatchEvent(customEvents.MESSAGE_HISTORY)
  }

  return (
    <WebSocketContext.Provider value={{ authenticated, close: disconnectWrap, enqueueSendFileMessage }}>
      {children}
    </WebSocketContext.Provider>
  )
}
