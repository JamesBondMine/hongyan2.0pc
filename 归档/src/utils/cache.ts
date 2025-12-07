import type { ICache, IEntity } from "./entity"

/**
 * 带 TTL 的 EntityID
 */
export type IEntityWithTtl = IEntity & { ttl?: number }

/**
 * 默认缓存时间
 */
export const DEFAULT_CACHE_DURATION = 15 /* minutes */ * 60 * 1000

/**
 * 按当前时间生成缓存对象
 *
 * @returns 缓存对象
 */
export const genCache = (): ICache => ({ __cachedAt: new Date().getTime() })
