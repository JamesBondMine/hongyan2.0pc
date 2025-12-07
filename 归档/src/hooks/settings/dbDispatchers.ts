import { useCallback } from "react"

import type { SettingId } from "~/entities"
import { useAppDispatch } from "~/store"
import { loadSetting } from "~/thunks"

/**
 * 返回用于加载设置项的函数
 *
 * @returns 用于加载设置项的函数
 */
export const useLoadSetting = () => {
  const dispatch = useAppDispatch()

  return useCallback((id: SettingId) => dispatch(loadSetting(id)), [dispatch])
}
