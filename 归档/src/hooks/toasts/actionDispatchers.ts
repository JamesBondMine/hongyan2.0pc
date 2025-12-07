import { useCallback } from "react"

import type { Toast } from "~/entities"
import { toastsSlice, useAppDispatch } from "~/store"
import type { EntityId } from "~/utils"

const { removeToast, setToast } = toastsSlice.actions

/**
 * 返回用于设置 Toast 的函数
 *
 * @returns 用于设置 Toast 的函数
 */
export const useSetToast = () => {
  const dispatch = useAppDispatch()

  return useCallback((toast: Toast) => dispatch(setToast(toast)), [dispatch])
}

/**
 * 返回用于移除 Toast 的函数
 *
 * @returns 用于移除 Toast 的函数
 */
export const useRemoveToast = () => {
  const dispatch = useAppDispatch()

  return useCallback((id: EntityId) => dispatch(removeToast(id)), [dispatch])
}
