import { createContext } from "react"

import type { Theme } from "~/system"

import { defaultMode, defaultTheme, ThemeMode } from "./contants"

/**
 * 风格 Context 接口
 */
export interface IThemeContext {
  // 模式
  mode: ThemeMode
  // 当前的风格
  theme: Theme
  /**
   * 按模式设置风格
   *
   * @param mode 风格模式
   */
  setTheme(mode: ThemeMode): void
}

/**
 * 风格的 Context
 */
export const ThemeContext = createContext<IThemeContext>({ mode: defaultMode, theme: defaultTheme, setTheme: () => {} })
