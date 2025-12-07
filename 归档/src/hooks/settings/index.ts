import type { PayloadAction } from "@reduxjs/toolkit"
import { useCallback, useEffect } from "react"
import Storage from "store"

import type { Setting, SettingId, Settings } from "~/entities"
import { getSystemLanguageMatchSync } from "~/utils/language"

import { useSetSetting } from "./actionDispatchers"
import { useSetting } from "./getters"

export * from "./actionDispatchers"
export * from "./dbDispatchers"
export * from "./getters"

/**
 * 返回设置项状态和设置函数
 *
 * @param id 设置项 ID
 * @param isRaw 是否返回原始数据，可能会有system 返回，这个并不属于语言标识
 * @returns 设置项状态和设置函数
 */
export const useSettingState = <I extends SettingId>(
  id: I,
  isRaw = false,
): [Settings[I], (value: Exclude<Settings[I], undefined>) => PayloadAction<Setting>] => {
  const state = useSetting(id)
  const setState = useSetSetting(id)

  if (!isRaw && id == "languageKey") {
    const lang = getSystemLanguageMatchSync((state || "") + "") as unknown as Settings[I] | undefined

    return [lang, setState]
  }

  return [state, setState]
}
