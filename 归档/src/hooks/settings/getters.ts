import type { SettingId, Settings } from "~/entities"
import { useAppSelector } from "~/store"

/**
 * 返回设置项的值
 *
 * @param id 设置项 ID
 * @returns 设置项的值或 undefined
 */
export const useSetting = <I extends SettingId, T extends Settings[I]>(id: I) =>
  useAppSelector((state) => state.settings.entities[id]?.value as T | undefined)

/**
 * 从设置状态中获取活动部分。
 *
 * @returns {string} 活动部分。
 */
export const useGetAcitveSection = () => useAppSelector((state) => state.settings.activeSection)
