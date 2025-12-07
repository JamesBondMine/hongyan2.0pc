import type { Theme } from "~/system"

import { darkTheme } from "./dark"
import { lightTheme } from "./light"

/**
 * 可用的风格模式
 */
export type ThemeMode = "LIGHT" | "DARK"

/**
 * 可用的风格选项
 */
export const themes: Record<ThemeMode, Theme> = {
  LIGHT: lightTheme,
  DARK: darkTheme,
}

/**
 * 默认的风格模式
 */
export const defaultMode: ThemeMode = "LIGHT"

/**
 * 默认的风格选项
 */
export const defaultTheme = themes[defaultMode]
