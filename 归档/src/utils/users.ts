import { IUser } from "~/entities"

import { EntityId } from "./entity"
import { getOneSyncTime, upsertOneSyncTime } from "./syncTime"

export interface BaseUserParams {
  excludeNotIn?: Record<string, any[]>
  includeIn?: Record<string, any[]>
  where?: Record<string, any>
  order?: any[]
  attributes?: any[]
  searchValue?: string
  searchKeys?: any[]
}

// 插入单个，可插入，可更新
export async function upsertOneUser(data: IUser) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneUser(data)
    } catch (error) {
      return { message: `插入单个失败: ${error}`, success: false }
    }
  }
}

// 批量插入
export async function addManyUsers(data: IUser[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.addManyUsers(data)
    } catch (error) {
      return { message: `批量插入失败: ${error}`, success: false }
    }
  }
}

// 批量更新
export async function updateManyUsers(data: IUser[]) {
  if (!data.length) return

  const results = await Promise.allSettled(data.map((value) => upsertOneUser(value)))

  // console.log(results)
  return results
}

// 批量更新字段
export async function updateManyUserFields(data: Partial<IUser>, where: Record<string, any>) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateManyUserFields(data, where)
    } catch (error) {
      return { message: `批量更新字段失败: ${error}`, success: false }
    }
  }
}

// 获取单个
export async function getOneUserById(id: EntityId): Promise<IUser | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getOneUser({ id }, [])
    } catch (error) {
      return undefined
    }
  }
}

// 批量获取
export async function getManyUsersByIds(ids: EntityId[]): Promise<IUser[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllUsers({ id: ids }, undefined, [])
    } catch (error) {
      return undefined
    }
  }
}

// 获取单个好友
export async function getOneFriendById(id: EntityId): Promise<IUser | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getOneUser({ id, status: 1 }, [])
    } catch (error) {
      return undefined
    }
  }
}

// 获取好友列表
export async function getAllFriends(): Promise<IUser[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllUsers({ status: 1 }, undefined, [])
    } catch (error) {
      return undefined
    }
  }
}

export async function getQueryAllUsers(queryParams?: {
  where?: Record<string, any>
  order?: any[]
  attributes?: any[]
  limit?: number
  excludeNotIn?: any
}): Promise<IUser[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getQueryAllUsers(queryParams)
    } catch (error) {
      return undefined
    }
  }
}

export async function getFriendByIds(ids: any[] = []): Promise<IUser[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllUsers({ status: 1 }, undefined, [], {
        id: ids,
      })
    } catch (error) {
      return undefined
    }
  }
}

export async function getUsersList(
  queryParams: {
    pageNo: number
    pageSize: number
  } & BaseUserParams,
): Promise<{ data: IUser[]; total: number } | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getUsersList(queryParams)
    } catch (error) {
      return undefined
    }
  }
}

// 递归调用获取数据库好友，避免一次性ipc传输数据大，造成页面卡死
export const getRecursionAllUsers = async (
  params?: BaseUserParams,
  pageNo = 1,
  pageSize = 3000,
  list: IUser[] = [],
) => {
  try {
    const result = await getUsersList({
      pageNo,
      pageSize,
      where: { status: 1 },
      ...params,
    })
    const data = result?.data || []

    if (data.length > 0) {
      list = list.concat(data)

      if (data.length === pageSize) {
        list = await getRecursionAllUsers(params, pageNo + 1, pageSize, list)
      }
    }
  } catch (error) {
    console.error(error)
  }

  return list
}

// 获取分组好友总数和在线人数
export async function getAllUserAndOnlineCount(
  excludeNotIn?: Record<string, any[]>,
  where?: Record<string, any>,
): Promise<{ totalCount: number; onlineCount: number; ugUuid: string | null }[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllUserAndOnlineCount({ where, excludeNotIn })
    } catch (error) {
      return undefined
    }
  }
}

export async function getAllFriendsDelete(): Promise<IUser[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllUsers({ status: 1, disableStatus: 4 }, undefined, [])
    } catch (error) {
      return undefined
    }
  }
}

// 获取非黑名单好友列表
export async function getAllFriendsNoBlocked(): Promise<IUser[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllUsers({ status: 1, blocked: false }, undefined, [])
    } catch (error) {
      return undefined
    }
  }
}

// 获取黑名单好友列表
export async function getAllBlockedFriends(): Promise<IUser[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllUsers({ status: 1, blocked: true }, undefined, [])
    } catch (error) {
      return undefined
    }
  }
}

// 设置好友列表增量时间
export function setUserLatestSyncTime(syncTime: string) {
  return upsertOneSyncTime("usersDB", syncTime)
}

// 设置好友列表更新时间
// export function setUserLatestUpdateTime(renewalTime: string) {
//   return upsertOneUpdateTime("usersDB", renewalTime)
// }

// 获取好友列表最新更新时间
export function getUserLatestUpdateTime() {
  return getOneSyncTime("usersDB")
}

// 删除单个好友
export async function deleteOneUser(id: EntityId) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteManyUsers({ id })
    } catch (error) {
      return { message: `删除单个好友失败: ${error}`, success: false }
    }
  }
}

// 批量删除好友
export async function deleteManyUsers(ids: EntityId[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteManyUsers({ id: ids })
    } catch (error) {
      return { message: `批量删除好友失败: ${error}`, success: false }
    }
  }
}

// 去除重复数据，合并
export const getUserMergeNoRepeat = <T>(users: (T & { id: EntityId })[]) => {
  const resUser: Record<EntityId, T> = {}

  // 转为对象合并数据
  users.forEach((user: T & { id: EntityId }) => {
    if (resUser[user.id]) {
      resUser[user.id] = { ...resUser[user.id], ...user }
    } else {
      resUser[user.id] = user
    }
  })

  return Object.values(resUser)
}
