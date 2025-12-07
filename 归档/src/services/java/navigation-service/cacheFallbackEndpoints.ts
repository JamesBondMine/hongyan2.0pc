import { getFullAppVersion } from "~/utils/common"

import {
  testNetworkBaseConfig,
  publicNetworkBaseConfig,
  independentNetworkBaseConfig,
  type NetworkEnvironment,
} from "./networkBaseConfig"

// 缓存配置的数据结构
type CachedNetworkConfig = {
  version: string
  environments: {
    [key in NetworkEnvironment]: {
      fallbackEndpoints: {
        domestic: string[]
        overseas: string[]
      }
      publishUrlOriginal: string
      sentryDsn: string
    }
  }
}

// 缓存配置的键名
const CACHE_KEY = "networkConfigCache"

/**
 * 获取所有环境的网络配置数据
 */
const getAllNetworkConfigs = (): CachedNetworkConfig["environments"] => {
  return {
    test: {
      fallbackEndpoints: testNetworkBaseConfig.fallbackEndpoints,
      publishUrlOriginal: testNetworkBaseConfig.publishUrlOriginal,
      sentryDsn: testNetworkBaseConfig.sentryDsn,
    },
    public: {
      fallbackEndpoints: publicNetworkBaseConfig.fallbackEndpoints,
      publishUrlOriginal: publicNetworkBaseConfig.publishUrlOriginal,
      sentryDsn: publicNetworkBaseConfig.sentryDsn,
    },
    independent: {
      fallbackEndpoints: independentNetworkBaseConfig.fallbackEndpoints,
      publishUrlOriginal: independentNetworkBaseConfig.publishUrlOriginal,
      sentryDsn: independentNetworkBaseConfig.sentryDsn,
    },
  }
}

/**
 * 创建默认的缓存配置
 */
const createDefaultCachedConfig = (version: string): CachedNetworkConfig => {
  return {
    version,
    environments: getAllNetworkConfigs(),
  }
}

/**
 * 确保缓存配置存在，如果不存在则创建默认配置
 */
const ensureCachedConfigExists = (existingConfig: any, currentVersion: string): CachedNetworkConfig => {
  let cachedConfig = existingConfig[CACHE_KEY] as CachedNetworkConfig | undefined

  if (!cachedConfig) {
    cachedConfig = createDefaultCachedConfig(currentVersion)
  }

  return cachedConfig
}

/**
 * 更新用户配置的通用方法
 */
const updateUserConfig = async (userConfigBridge: any, updatedConfig: any, operation: string): Promise<boolean> => {
  const updateResult = await userConfigBridge.writeUserConfig(updatedConfig)

  if (updateResult.success) {
    console.log(`${operation}成功`)

    return true
  } else {
    console.error(`${operation}失败:`, updateResult.error)

    return false
  }
}

/**
 * 读取用户配置的通用方法
 */
const readUserConfig = async (userConfigBridge: any): Promise<any | null> => {
  const configResult = await userConfigBridge.readUserConfig()

  if (!configResult.success) {
    console.warn("读取用户配置失败:", configResult.error)

    return null
  }

  return configResult.data || {}
}

/**
 * 缓存网络配置到用户配置文件中
 * 如果版本不同则覆盖存储，如果版本相同则不存储
 */
export const cacheNetworkConfig = async (): Promise<void> => {
  try {
    // 检查是否有用户配置桥接
    if (!window.__ELECTRON_CONTEXT_USER_CONFIG__) {
      console.warn("用户配置桥接不可用，无法缓存网络配置")

      return
    }

    const userConfigBridge = window.__ELECTRON_CONTEXT_USER_CONFIG__
    const currentVersion = getFullAppVersion()

    // 读取现有的用户配置
    const existingConfig = await readUserConfig(userConfigBridge)

    if (!existingConfig) return

    const cachedConfig = existingConfig[CACHE_KEY] as CachedNetworkConfig | undefined

    // 检查版本是否相同
    if (cachedConfig && cachedConfig.version === currentVersion) {
      console.log("网络配置版本相同，无需更新缓存")

      return
    }

    // 构建新的缓存配置
    const newCachedConfig = createDefaultCachedConfig(currentVersion)

    // 更新用户配置
    const updatedConfig = {
      ...existingConfig,
      [CACHE_KEY]: newCachedConfig,
    }

    await updateUserConfig(userConfigBridge, updatedConfig, `网络配置已缓存，版本: ${currentVersion}`)
  } catch (error) {
    console.error("缓存网络配置时发生错误:", error)
  }
}

/**
 * 从用户配置中读取缓存的网络配置
 */
export const getCachedNetworkConfig = async (): Promise<CachedNetworkConfig | null> => {
  try {
    if (!window.__ELECTRON_CONTEXT_USER_CONFIG__) {
      console.warn("用户配置桥接不可用，无法读取缓存的网络配置")

      return null
    }

    const userConfigBridge = window.__ELECTRON_CONTEXT_USER_CONFIG__
    const config = await readUserConfig(userConfigBridge)

    if (!config) return null

    const cachedConfig = config[CACHE_KEY] as CachedNetworkConfig | undefined

    return cachedConfig || null
  } catch (error) {
    console.error("读取缓存的网络配置时发生错误:", error)

    return null
  }
}

/**
 * 获取指定环境的缓存网络配置
 */
export const getCachedNetworkConfigByEnvironment = async (
  environment: NetworkEnvironment,
): Promise<CachedNetworkConfig["environments"][NetworkEnvironment] | null> => {
  try {
    const cachedConfig = await getCachedNetworkConfig()

    if (!cachedConfig) {
      return null
    }

    return cachedConfig.environments[environment] || null
  } catch (error) {
    console.error(`获取环境 ${environment} 的缓存网络配置时发生错误:`, error)

    return null
  }
}

/**
 * 更新指定环境的网络配置数据
 * @param environment 网络环境
 * @param fallbackEndpoints 新的 fallbackEndpoints 数据
 * @param publishUrlOriginal 新的 publishUrlOriginal 数据（可选）
 * @param sentryDsn 新的 sentryDsn 数据（可选）
 */
export const updateFallbackEndpoints = async (
  environment: NetworkEnvironment,
  fallbackEndpoints: {
    domestic: string[]
    overseas: string[]
  },
  publishUrlOriginal?: string,
  sentryDsn?: string,
): Promise<boolean> => {
  try {
    if (!window.__ELECTRON_CONTEXT_USER_CONFIG__) {
      console.warn("用户配置桥接不可用，无法更新 fallbackEndpoints")

      return false
    }

    const userConfigBridge = window.__ELECTRON_CONTEXT_USER_CONFIG__
    const currentVersion = getFullAppVersion()

    // 读取现有的用户配置
    const existingConfig = await readUserConfig(userConfigBridge)

    if (!existingConfig) return false

    // 确保缓存配置存在
    const cachedConfig = ensureCachedConfigExists(existingConfig, currentVersion)

    // 更新指定环境的网络配置
    if (cachedConfig.environments[environment]) {
      cachedConfig.environments[environment].fallbackEndpoints = fallbackEndpoints
      // console.log(`已更新环境 ${environment} 的 fallbackEndpoints:`, fallbackEndpoints)

      // 更新 publishUrlOriginal（如果提供）
      if (publishUrlOriginal) {
        cachedConfig.environments[environment].publishUrlOriginal = publishUrlOriginal
        // console.log(`已更新环境 ${environment} 的 publishUrlOriginal:`, publishUrlOriginal)
      }

      // 更新 sentryDsn（如果提供）
      if (sentryDsn) {
        cachedConfig.environments[environment].sentryDsn = sentryDsn
        // console.log(`已更新环境 ${environment} 的 sentryDsn:`, sentryDsn)
      }
    } else {
      console.warn(`环境 ${environment} 不存在，无法更新网络配置`)

      return false
    }

    // 更新用户配置
    const updatedConfig = {
      ...existingConfig,
      [CACHE_KEY]: cachedConfig,
    }

    return await updateUserConfig(
      userConfigBridge,
      updatedConfig,
      `环境 ${environment} 的 fallbackEndpoints 已成功更新并保存`,
    )
  } catch (error) {
    console.error("更新 fallbackEndpoints 时发生错误:", error)

    return false
  }
}

/**
 * 批量更新多个环境的网络配置数据
 * @param updates 环境更新数据映射
 */
export const batchUpdateFallbackEndpoints = async (
  updates: Partial<{
    [key in NetworkEnvironment]: {
      fallbackEndpoints: {
        domestic: string[]
        overseas: string[]
      }
      publishUrlOriginal?: string
      sentryDsn?: string
    }
  }>,
): Promise<boolean> => {
  try {
    if (!window.__ELECTRON_CONTEXT_USER_CONFIG__) {
      console.warn("用户配置桥接不可用，无法批量更新 fallbackEndpoints")

      return false
    }

    const userConfigBridge = window.__ELECTRON_CONTEXT_USER_CONFIG__
    const currentVersion = getFullAppVersion()

    // 读取现有的用户配置
    const existingConfig = await readUserConfig(userConfigBridge)

    if (!existingConfig) return false

    // 确保缓存配置存在
    const cachedConfig = ensureCachedConfigExists(existingConfig, currentVersion)

    // 批量更新指定环境的网络配置
    let hasUpdates = false
    for (const [environment, configData] of Object.entries(updates)) {
      const env = environment as NetworkEnvironment

      if (cachedConfig.environments[env] && configData) {
        // 更新 fallbackEndpoints
        if (configData.fallbackEndpoints) {
          cachedConfig.environments[env].fallbackEndpoints = configData.fallbackEndpoints
          console.log(`已更新环境 ${env} 的 fallbackEndpoints:`, configData.fallbackEndpoints)
          hasUpdates = true
        }

        // 更新 publishUrlOriginal（如果提供）
        if (configData.publishUrlOriginal !== undefined) {
          cachedConfig.environments[env].publishUrlOriginal = configData.publishUrlOriginal
          console.log(`已更新环境 ${env} 的 publishUrlOriginal:`, configData.publishUrlOriginal)
          hasUpdates = true
        }

        // 更新 sentryDsn（如果提供）
        if (configData.sentryDsn !== undefined) {
          cachedConfig.environments[env].sentryDsn = configData.sentryDsn
          console.log(`已更新环境 ${env} 的 sentryDsn:`, configData.sentryDsn)
          hasUpdates = true
        }
      }
    }

    if (!hasUpdates) {
      console.warn("没有有效的更新数据")

      return false
    }

    // 更新用户配置
    const updatedConfig = {
      ...existingConfig,
      [CACHE_KEY]: cachedConfig,
    }

    return await updateUserConfig(userConfigBridge, updatedConfig, "批量更新 fallbackEndpoints 已成功保存")
  } catch (error) {
    console.error("批量更新 fallbackEndpoints 时发生错误:", error)

    return false
  }
}

/**
 * 清除缓存的网络配置
 */
export const clearCachedNetworkConfig = async (): Promise<void> => {
  try {
    if (!window.__ELECTRON_CONTEXT_USER_CONFIG__) {
      console.warn("用户配置桥接不可用，无法清除缓存的网络配置")

      return
    }

    const userConfigBridge = window.__ELECTRON_CONTEXT_USER_CONFIG__
    const config = await readUserConfig(userConfigBridge)

    if (!config) return

    delete config[CACHE_KEY]
    await updateUserConfig(userConfigBridge, config, "缓存的网络配置已清除")
  } catch (error) {
    console.error("清除缓存的网络配置时发生错误:", error)
  }
}
