import { useCallback } from "react"

import type { SettingId, Settings } from "~/entities"
import { settingsSlice, useAppDispatch } from "~/store"

const { set } = settingsSlice.actions

/**
 * 返回用于设置特定设置项的函数
 *
 * @param id 设置项 ID
 * @returns 用于设置特定设置项的函数
 */
export const useSetSetting = <I extends SettingId, T extends Settings[I]>(id: I) => {
  const dispatch = useAppDispatch()

  return useCallback((value: Exclude<T, undefined>) => dispatch(set({ id, value })), [id, dispatch])
}
