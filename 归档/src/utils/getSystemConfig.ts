type LanguageType = {
  content: string
}

type SystemConfigLanguageType = LanguageType | undefined
/**
 * 获取系统配置语言
 * @returns 返回系统 配置语言 code
 */

export const getSystemConfigLanguage = async (): Promise<SystemConfigLanguageType> => {
  if (window.__ELECTRON_CONTEXT_SYSTEM_CONFIG_BRIDGE__) {
    const result = await window.__ELECTRON_CONTEXT_SYSTEM_CONFIG_BRIDGE__.getSystemLanguag()

    return result
  } else {
    return undefined
  }
}

// 获取本地自定义配置
export const getLocalConfig = async () => {
  if (!window.__ELECTRON_CONTEXT_SYSTEM_CONFIG_BRIDGE__) return {}

  const result = await window.__ELECTRON_CONTEXT_SYSTEM_CONFIG_BRIDGE__.getLocalConfig()

  return result
}
