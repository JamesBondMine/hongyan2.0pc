import { useCallback, useMemo, useState } from "react"

import { ThemeProvider as MUIThemeProvider } from "~/system"

import { defaultMode, ThemeMode, themes } from "./contants"
import { ThemeContext } from "./ThemeContext"

/**
 * 风格 Provider
 *
 * @param props 风格 Provider 属性
 * @returns 风格 Provider 节点
 */
export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<ThemeMode>(defaultMode)
  const setTheme = useCallback((themeMode: ThemeMode) => {
    setMode(themeMode)
  }, [])
  const theme = useMemo(() => themes[mode], [mode])

  return (
    <ThemeContext.Provider value={{ mode: mode, theme, setTheme }}>
      <MUIThemeProvider theme={theme}>{children}</MUIThemeProvider>
    </ThemeContext.Provider>
  )
}
