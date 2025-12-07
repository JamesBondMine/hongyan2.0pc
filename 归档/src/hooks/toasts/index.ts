import { useCallback } from "react"

import type { Toast } from "~/entities"

import { useRemoveToast, useSetToast } from "./actionDispatchers"

export * from "./actionDispatchers"
export * from "./getters"

/**
 * 返回弹出 Toast 并延时消失的函数
 *
 * @returns 弹出 Toast 并延时消失的函数
 */
export const useFlashToast = () => {
  const setToast = useSetToast()
  const removeToast = useRemoveToast()

  return useCallback(
    (message: string, timeout = 2000) => {
      const id = `${new Date().getTime()}${Math.random().toString().substring(2)}`.substring(0, 20)
      const toast: Toast = { id, message }
      setToast(toast)
      setTimeout(() => {
        removeToast(id)
      }, timeout)
    },
    [setToast, removeToast],
  )
}
