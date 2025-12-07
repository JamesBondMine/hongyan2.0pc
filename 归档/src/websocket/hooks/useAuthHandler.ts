import { format } from "date-fns"
import { t } from "i18next"
import { useCallback, useRef } from "react"

import { useFlashToast } from "~/hooks/toasts"
import { AuthResponse, buildAuthRequest } from "~/proto"
import { login } from "~/services"
import { session } from "~/session"
import { popupModule, setForbiddenUserModal } from "~/StateManager"
import { generateId, resizeElectronMinWindow } from "~/utils"

import type { SendMessageFunction } from "./types"

const MAX_FAILED_COUNT = 3

/**
 * 返回认证 handler
 *
 * @param sendMessage 发送消息
 * @param callback 认证结果回调函数
 * @param successHandler 认证成功后执行的回调函数
 * @returns 认证 handler
 */

export const useAuthHandler = (
  sendMessage: SendMessageFunction,
  callback: (authenticated: boolean) => void,
  successHandler: () => void,
) => {
  const authMessageIdRef = useRef<string>()
  const failedCounterRef = useRef(0)

  // 认证当前用户
  const authenticate = useCallback(() => {
    // 生成新的消息 ID，记录 ID 并发送（接收到 Auth 消息回复时检查消息 ID）
    const messageId = `AUTH-${generateId()}`
    const { payload, payloadObj } = buildAuthRequest(messageId)
    authMessageIdRef.current = messageId

    console.log("发送长连接鉴权消息：", payloadObj)
    sendMessage(payload, payloadObj, true)
  }, [sendMessage])

  // 处理认证响应
  const flashToast = useFlashToast()
  const handleAuthResponse = useCallback(
    async (response: AuthResponse) => {
      const { authenticated, message, messageId, code } = response
      console.log("长链接鉴权：", response)

      // 身份信息验证失败 || token过期失效 更新token
      if (code === 10005 || code === 10002 || code === 40035 || code === 10007 || code === 40038) {
        const token = await login.refreshToken()
        session.refresh(token)

        return
      }

      if (code === 40015) {
        // 账号封禁
        popupModule.dispatch(setForbiddenUserModal({ userId: "", type: 2, message: response.message || "" }))

        return
      }

      if (code === 40029) {
        // 设备封禁
        popupModule.dispatch(setForbiddenUserModal({ userId: "", type: 11, message: response.message || "" }))
      }

      if (code === 40030) {
        // IP封禁
        popupModule.dispatch(setForbiddenUserModal({ userId: "", type: 10, message: response.message || "" }))
      }

      // 40051：自动刷新token不一致 40050：自动刷新token过期
      if (code === 40050 || code === 40051) {
        session.signOut()

        return
      }

      // 用户token已销毁
      if (code === 40061) {
        session.signOut()
        resizeElectronMinWindow()
        window.globalNavigate?.("/login")

        return
      }

      // 登录 IP 不在白名单内
      if (code === 90018) {
        const errorMsg = t("登录IP不在白名单内", { ip: message })
        flashToast(errorMsg)
        session.signOut()
        resizeElectronMinWindow()
        window.globalNavigate?.("/login")

        return
      }

      // 长链接认证时“用户已经注销的”，应提示错误并退出登录
      if (code === 900017) {
        message && flashToast(message)
        session.signOut()

        return
      }

      // if (code === 10007) {
      //   return
      // }

      if (!authenticated) {
        if (failedCounterRef.current > MAX_FAILED_COUNT) {
          return session.signOut()
        }

        failedCounterRef.current += 1
        flashToast(message)
      } else {
        failedCounterRef.current = 0
        // 长链接鉴权没有任何问题
        console.log(format(new Date(), "mm分ss秒"), "鉴权成功")

        successHandler()
      }

      callback(messageId === authMessageIdRef.current)
    },
    [callback, flashToast],
  )

  return { authenticate, handleAuthResponse }
}
