// 导出主服务类
export { IMNavigationService } from "./IMNavigationService"
export type { NavigationConfig, NavigationResult } from "./IMNavigationService"

// 导出各个模块
export { HttpDNSModule } from "./modules/HttpDNSModule"
export type { DNSItemResult } from "./modules/HttpDNSModule"

export { WebSocketRacingModule } from "./modules/WebSocketRacingModule"
export type { NodeInfo } from "./modules/WebSocketRacingModule"

export { NodeSelectionModule } from "./modules/NodeSelectionModule"
export type { SelectionResult, SelectionStrategy } from "./modules/NodeSelectionModule"

// 导出网络配置相关
export { testNetworkBaseConfig, publicNetworkBaseConfig, independentNetworkBaseConfig } from "./networkBaseConfig"
export type { NetworkBaseConfig, NetworkEnvironment, FallbackEndpoints } from "./networkBaseConfig"

// 导出缓存相关功能
export {
  cacheNetworkConfig,
  getCachedNetworkConfig,
  getCachedNetworkConfigByEnvironment,
  clearCachedNetworkConfig,
} from "./cacheFallbackEndpoints"
