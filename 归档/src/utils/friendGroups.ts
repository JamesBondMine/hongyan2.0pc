import { Groupings } from "~/entities"

import { EntityId } from "./entity"
import { getOneSyncTime, upsertOneSyncTime } from "./syncTime"

/**
 * 好友分组数据库操作工具函数
 */

// ==================== 插入/更新操作 ====================

/**
 * 插入或更新单个好友分组
 */
export async function upsertOneFriendGroup(data: Groupings) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneFriendGroup(data)
    } catch (error) {
      return { message: `插入或更新单个分组失败: ${error}`, success: false }
    }
  }
}

/**
 * 批量添加好友分组
 */
export async function addManyFriendGroups(data: Groupings[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.addManyFriendGroups(data)
    } catch (error) {
      return { message: `批量添加分组失败: ${error}`, success: false }
    }
  }
}

/**
 * 批量更新好友分组
 */
export async function updateManyFriendGroups(data: Groupings[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateManyFriendGroups(data)
    } catch (error) {
      return { message: `批量更新分组失败: ${error}`, success: false }
    }
  }
}

/**
 * 批量更新好友分组的指定字段
 */
export async function updateManyFriendGroupFields(data: Partial<Groupings>, where: Record<string, any>) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateManyFriendGroupFields(data, where)
    } catch (error) {
      return { message: `批量更新分组字段失败: ${error}`, success: false }
    }
  }
}

// ==================== 查询操作 ====================

/**
 * 根据ID获取单个好友分组
 */
export async function getOneFriendGroupById(id: EntityId): Promise<Groupings | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getOneFriendGroup({ ugUuid: id }, [])
    } catch (error) {
      return undefined
    }
  }
}

/**
 * 获取所有好友分组
 * @param where 查询条件
 * @param order 排序条件，默认按 ugOrder 升序
 */
export async function getAllFriendGroups(
  where?: Record<string, any>,
  order: any[] = [["ugOrder", "ASC"]],
): Promise<Groupings[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllFriendGroups(where || {}, null, order)
    } catch (error) {
      return undefined
    }
  }
}

/**
 * 批量获取好友分组
 */
export async function getManyFriendGroupsByIds(ids: EntityId[]): Promise<Groupings[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllFriendGroups({ ugUuid: ids }, null, [["ugOrder", "ASC"]])
    } catch (error) {
      return undefined
    }
  }
}

/**
 * 获取默认分组
 */
export async function getDefaultFriendGroup(): Promise<Groupings | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getOneFriendGroup({ ugType: "-1" }, [])
    } catch (error) {
      return undefined
    }
  }
}

/**
 * 获取用户创建的分组（非默认分组）
 */
export async function getUserCreatedFriendGroups(): Promise<Groupings[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllFriendGroups({ ugType: "1" }, null, [["ugOrder", "ASC"]])
    } catch (error) {
      return undefined
    }
  }
}

// ==================== 删除操作 ====================

/**
 * 删除单个好友分组
 */
export async function deleteOneFriendGroup(id: EntityId) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteManyFriendGroups({ ugUuid: id })
    } catch (error) {
      return { message: `删除单个分组失败: ${error}`, success: false }
    }
  }
}

/**
 * 批量删除好友分组
 */
export async function deleteManyFriendGroups(ids: EntityId[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteManyFriendGroups({ ugUuid: ids })
    } catch (error) {
      return { message: `批量删除分组失败: ${error}`, success: false }
    }
  }
}

/**
 * 清空所有好友分组
 */
export async function deleteAllFriendGroups() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteAllFriendGroups()
    } catch (error) {
      return { message: `清空所有分组失败: ${error}`, success: false }
    }
  }
}

// ==================== 统计操作 ====================

/**
 * 统计好友分组数量
 */
export async function countFriendGroups(where?: Record<string, any>): Promise<number> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.countFriendGroups(where || {})
    } catch (error) {
      return 0
    }
  }

  return 0
}

// ==================== 同步时间操作 ====================

/**
 * 设置好友分组列表增量同步时间
 */
export function setFriendGroupLatestSyncTime(syncTime: string) {
  return upsertOneSyncTime("friendGroupsDB", syncTime)
}

/**
 * 获取好友分组列表最新同步时间
 */
export function getFriendGroupLatestSyncTime() {
  return getOneSyncTime("friendGroupsDB")
}

/**
 * 获取好友分组最新更新时间
 */
export async function getFriendGroupLatestUpdateTime(): Promise<string | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getFriendGroupLatestUpdateTime({})
    } catch (error) {
      return undefined
    }
  }
}

// ==================== 工具函数 ====================

/**
 * 去除重复的分组数据并合并
 */
export const getFriendGroupMergeNoRepeat = <T>(groups: (T & { ugUuid: EntityId })[]) => {
  const resGroups: Record<EntityId, T> = {}

  // 转为对象合并数据
  groups.forEach((group: T & { ugUuid: EntityId }) => {
    if (resGroups[group.ugUuid]) {
      resGroups[group.ugUuid] = { ...resGroups[group.ugUuid], ...group }
    } else {
      resGroups[group.ugUuid] = group
    }
  })

  return Object.values(resGroups)
}

/**
 * 根据分组类型过滤分组
 */
export function filterFriendGroupsByType(groups: Groupings[], type: "-1" | "1"): Groupings[] {
  return groups.filter((group) => group.ugType === type)
}

/**
 * 按 ugOrder 排序分组
 */
export function sortFriendGroupsByOrder(groups: Groupings[], desc = false): Groupings[] {
  return [...groups].sort((a, b) => {
    return desc ? b.ugOrder - a.ugOrder : a.ugOrder - b.ugOrder
  })
}
