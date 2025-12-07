import type { Comparer, Dictionary as EntityDictionary, EntityId, Update as EntityUpdate } from "@reduxjs/toolkit"

import { Conversation } from "~/entities"

export type { EntityDictionary, EntityId, EntityUpdate }

/**
 * IEntity 接口，必须包含类型为 Redux Toolkit 中 EntityId 的 id 字段
 */
export interface IEntity {
  id: EntityId
}

/**
 * ICache 接口，用来记录 entity 的缓存时间
 */
export interface ICache {
  __cachedAt: number
}

/**
 * Entity 泛型，确保类型实现了 IEntity 接口
 */
export type Entity<T> = IEntity & T

/**
 * 带缓存的 Entity 泛型，增加了 ICache 接口的实现
 */
export type CachedEntity<T> = ICache & Entity<T>

/**
 * 默认的 EntityId 比较器，对于数字按大小排序，对于字符串按字典顺序排序
 *
 * @param e1 第一个 entity
 * @param e2 第二个 entity
 * @returns 一个数字表示第一个 entity 在第二个 entity 之前（<0）、相同（=0）还是之后（>0）
 */
export const entityIdComparer: Comparer<IEntity> = ({ id: a }, { id: b }) => {
  if (typeof a === "number" && typeof b === "number") {
    return a - b
  }

  return String(a).localeCompare(String(b))
}

export const conversationComparer: Comparer<Conversation> = (
  { latestMessageTimestamp: a = 0 },
  { latestMessageTimestamp: b = 0 },
) => {
  return b - a
}
