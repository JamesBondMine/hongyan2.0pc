import { useContext } from "react"

import { ThemeContext } from "./ThemeContext"

/**
 * 使用风格 Provider 提供的风格实例
 *
 * @returns 风格实例
 */
export const useTheme = () => useContext(ThemeContext)
