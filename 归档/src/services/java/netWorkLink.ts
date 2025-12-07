// 导航服务统一入口
import Storage from "store"

import { SystemConfigEnum } from "~/constant"
import {
  AUTO_NETWORK_TYPE_ORDER,
  NonAutoEnvType,
  EnvType,
  navVersion,
} from "~/services/java/navigation-service/networkBaseConfig"
import { getOneSystemConfig } from "~/utils/systemConfig"

import { IMNetworkLink } from "./IMNetworkLink"
import { IMNavigationService } from "./navigation-service"

/**
 * 统一的导航链路选择服务
 * 根据用户配置的版本选择使用 nav2.0 (IMNetworkLink) 或 nav3.0 (IMNavigationService)
 */
export class UnifiedNavigationService {
  // 自动模式的网络类型顺序
  private static readonly AUTO_NETWORK_ORDER = AUTO_NETWORK_TYPE_ORDER

  /**
   * 统一的导航方法
   * @param networkType 网络类型 EnvType
   * @param corporateNumber 企业号
   * @param autoSubmit 是否自动提交
   * @returns 导航结果
   */
  static async navigate(networkType: EnvType, corporateNumber: string, autoSubmit?: boolean): Promise<any> {
    try {
      if (networkType === EnvType.AUTO) {
        // 自动模式：依次尝试各种网络类型
        return await this.navigateWithAutoMode(corporateNumber, autoSubmit)
      } else {
        // 指定网络类型模式
        return await this.navigateWithSpecificType(networkType, corporateNumber, autoSubmit)
      }
    } catch (error) {
      console.error("=>(netWorkLink.ts) 导航失败:", error)
      throw error
    }
  }

  /**
   * 自动模式连接函数 - 依次尝试各种网络类型
   * @param corporateNumber 企业号
   * @param autoSubmit 是否自动提交
   * @returns 导航结果
   */
  private static async navigateWithAutoMode(corporateNumber: string, autoSubmit?: boolean): Promise<any> {
    console.log("=>(netWorkLink.ts) 开始自动模式导航")

    for (const type of this.AUTO_NETWORK_ORDER) {
      try {
        console.log(`=>(netWorkLink.ts) 自动模式尝试网络类型: ${type}`)
        const result = await this.navigateWithSpecificType(type, corporateNumber, autoSubmit)

        if (result && result.status) {
          console.log(`=>(netWorkLink.ts) 自动模式成功连接: ${type}`)

          return result
        }
      } catch (error) {
        console.warn(`=>(netWorkLink.ts) 自动模式网络类型 ${type} 连接失败:`, error)
        continue
      }
    }

    console.error("=>(netWorkLink.ts) 自动模式所有网络类型都连接失败")

    return null
  }

  /**
   * 指定网络类型连接函数
   * @param networkType 网络类型
   * @param corporateNumber 企业号
   * @param autoSubmit 是否自动提交
   * @returns 导航结果
   */
  private static async navigateWithSpecificType(
    networkType: NonAutoEnvType,
    corporateNumber: string,
    autoSubmit?: boolean,
  ): Promise<any> {
    // 获取用户配置的nav版本
    const savedNavVersion = await getOneSystemConfig(SystemConfigEnum.NAV_VERSION, "navVersion")
    const currentNavVersion = savedNavVersion || navVersion.NAV3 // 默认使用nav3.0

    console.log(`=>(netWorkLink.ts) 使用导航版本: ${currentNavVersion}, 网络类型: ${networkType}`)

    if (currentNavVersion === navVersion.NAV2) {
      // 使用nav2.0 (IMNetworkLink)
      console.log(`=>(netWorkLink.ts) 使用nav2.0进行导航`)
      const networkLink = IMNetworkLink.getInstance(networkType, corporateNumber)
      Storage.set(SystemConfigEnum.ENV_TYPE, networkType)

      return await networkLink.startLoginNetwork(autoSubmit)
    } else {
      // 使用nav3.0 (IMNavigationService)
      console.log(`=>(netWorkLink.ts) 使用nav3.0进行导航`)
      const navigationService = IMNavigationService.getInstance(networkType, corporateNumber)
      Storage.set(SystemConfigEnum.ENV_TYPE, networkType)

      return await navigationService.navigate()
    }
  }

  /**
   * 获取当前使用的导航版本
   * @returns 当前导航版本
   */
  static async getCurrentNavVersion(): Promise<navVersion> {
    try {
      const savedNavVersion = await getOneSystemConfig(SystemConfigEnum.NAV_VERSION, "navVersion")

      return (savedNavVersion as navVersion) || navVersion.NAV3
    } catch (error) {
      console.error("=>(netWorkLink.ts) 获取导航版本失败:", error)

      return navVersion.NAV3 // 默认返回nav3.0
    }
  }

  /**
   * 统一的重连方法
   * 根据当前导航版本选择使用对应的重连方法
   * @returns Promise<any> 重连结果
   */
  static async reconnect(): Promise<any> {
    try {
      // 获取当前使用的导航版本
      const currentNavVersion = await this.getCurrentNavVersion()

      console.log(`[UnifiedNavigationService] 开始重连，导航版本: ${currentNavVersion}`)

      if (currentNavVersion === navVersion.NAV2) {
        // 使用nav2.0 (IMNetworkLink) 的重连方法
        console.log(`[UnifiedNavigationService] 使用nav2.0重连方法`)
        const networkLink = IMNetworkLink.getInstance()

        return await networkLink.startLoginNetwork(false)
      } else {
        // 使用nav3.0 (IMNavigationService) 的重连方法
        console.log(`[UnifiedNavigationService] 使用nav3.0重连方法`)
        const navigationService = IMNavigationService.getInstance()

        return await navigationService.reExecuteThirdPhase()
      }
    } catch (error) {
      console.error(`[UnifiedNavigationService] 重连失败:`, error)
      throw error
    }
  }

  /**
   * 统一的清除本地配置方法
   * 根据当前导航版本选择使用对应的清除方法
   * @param serviceId 服务ID（企业号）
   * @returns Promise<void>
   */
  static async clearLocalConfig(serviceId: string): Promise<void> {
    if (!serviceId) {
      console.log("[UnifiedNavigationService] serviceId is null")

      return
    }

    try {
      // 获取当前使用的导航版本
      const currentNavVersion = await this.getCurrentNavVersion()

      console.log(`[UnifiedNavigationService] 清除本地配置，导航版本: ${currentNavVersion}, 服务ID: ${serviceId}`)

      if (currentNavVersion === navVersion.NAV2) {
        // 使用nav2.0 (IMNetworkLink) 的清除方法
        console.log(`[UnifiedNavigationService] 使用nav2.0清除方法`)
        await IMNetworkLink.getInstance().clareLocalOssConfig(serviceId)
      } else {
        // 使用nav3.0 (IMNavigationService) 的清除方法
        console.log(`[UnifiedNavigationService] 使用nav3.0清除方法`)
        // 需要获取一个实例来调用清除方法，这里使用默认环境
        const navigationService = IMNavigationService.getInstance()
        await navigationService.clearLocalNavigationConfig(serviceId)
      }

      console.log(`[UnifiedNavigationService] 本地配置清除完成: ${serviceId}`)
    } catch (error) {
      console.error(`[UnifiedNavigationService] 清除本地配置失败: ${serviceId}`, error)
      throw error
    }
  }
}
