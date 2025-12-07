import Storage from "store"

import { GROUP_SWITCH_ENUM } from "~/constant"
import { IGroup, IGroupChat } from "~/entities"
import { GroupActivityLevelRulesResponse } from "~/services/java/biz-sdk/GroupService"

import { EntityId } from "./entity"
import { getOneSyncTime, upsertOneSyncTime, upsertOneUpdateTime } from "./syncTime"

// 插入单个，可插入，可更新
export async function upsertOneGroupChat(data: IGroupChat) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneGroupChat(data)
    } catch (error) {
      return { message: `插入单个失败: ${error}`, success: false }
    }
  }
}

// 批量插入
export async function addManyGroupChats(data: IGroupChat[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.addManyGroupChats(data)
    } catch (error) {
      return { message: `批量插入失败: ${error}`, success: false }
    }
  }
}

// 批量更新
export async function updateManyGroupChats(data: IGroupChat[], updateFields?: string[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateManyGroupChats(data, updateFields)
    } catch (error) {
      return { message: `批量更新失败: ${error}`, success: false }
    }
  }
}

// 批量更新字段
export async function updateManyGroupChatFields(data: Partial<IGroupChat>, ids: EntityId[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateManyGroupChatFields(data, { id: ids })
    } catch (error) {
      return { message: `批量更新字段失败: ${error}`, success: false }
    }
  }
}

// 获取单个
export async function getOneGroupChatById(id: EntityId): Promise<IGroupChat | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getOneGroupChat({ id }, [])
    } catch (error) {
      return undefined
    }
  }
}

// 批量获取列表
export async function getManyGroupChatsByIds(ids: EntityId[]): Promise<IGroupChat[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllGroupChats({ id: ids }, undefined, [])
    } catch (error) {
      return undefined
    }
  }
}

// 获取列表
export async function getAllGroupChats(): Promise<IGroup[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      const res = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllGroupChats({}, undefined, [])

      if (!res) return undefined

      return res.map((item) => ({ ...item, loadingGroupMember: false }))
    } catch (error) {
      return undefined
    }
  }
}

// 设置列表增量时间
export function setGroupChatLatestSyncTime(syncTime: string) {
  return upsertOneSyncTime("groupChatsDB", syncTime)
}

// 设置列表更新时间
export function setGroupChatLatestUpdateTime(renewalTime: string) {
  return upsertOneUpdateTime("groupChatsDB", renewalTime)
}

// 获取列表最新更新时间
export function getGroupChatLatestUpdateTime() {
  return getOneSyncTime("groupChatsDB")
}

// 删除单个
export async function deleteOneGroupChat(id: EntityId) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteManyGroupChats({ id })
    } catch (error) {
      return { message: `删除单个失败: ${error}`, success: false }
    }
  }
}

// 分页查询
export async function getQueryGroupChats(queryParams: {
  pageNo: number
  pageSize: number
  excludeNotIn?: Record<string, any[]>
  where?: Record<string, any>
  order?: any[]
  attributes?: any[]
  searchValue?: string
  searchKeys?: string[]
}): Promise<{ data: IGroupChat[] | undefined; total: number } | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getQueryGroupChats(queryParams)
    } catch (error) {
      return undefined
    }
  }
}

// 批量删除
// export async function deleteManyGroupChats(ids: EntityId[]) {
//   if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
//     try {
//       return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteManyGroupChats({ id: ids })
//     } catch (error) {
//       return { message: `批量删除失败: ${error}`, success: false }
//     }
//   }
// }

// 获取活跃度规则
export function getGroupActivityLevelRules() {
  const activityLevelRules = (Storage.get("ACTIVITY_LEVEL_RULES") || {}) as GroupActivityLevelRulesResponse
  const sendMessageAction = activityLevelRules.actions?.find((action) => action.actionType === "sendMessage")
  const firstReadMessageOfDayAction = activityLevelRules.actions?.find(
    (action) => action.actionType === "firstReadMessageOfDay",
  )
  const levelList = activityLevelRules?.levels || []
  // 对 levelList 按 minScore 进行升序排序
  levelList.sort((a, b) => b.minScore - a.minScore)

  return {
    levels: levelList,
    dailyLimit: activityLevelRules?.dailyLimit || 100,
    sendMessageScore: sendMessageAction?.score || 1,
    firstReadMessageScore: firstReadMessageOfDayAction?.score || 1,
  }
}

// 根据积分返回用户等级
export function getMemberLevelByScore({
  score,
  isShowActivityLevel = GROUP_SWITCH_ENUM.CLOSE,
}: {
  score?: number
  isShowActivityLevel?: GROUP_SWITCH_ENUM
}) {
  if (!isShowActivityLevel) return ""

  const { levels: levelList } = getGroupActivityLevelRules()

  if (!levelList || !levelList.length) return "LV1"

  // 对 levelList 按 minScore 进行升序排序
  levelList.sort((a, b) => a.minScore - b.minScore)
  // 默认展示
  const defaultLevelName = levelList[0].alias || levelList[0].level

  if (!score) return defaultLevelName

  // 遍历排序后的 levelList 查找对应等级
  for (let i = levelList.length - 1; i >= 0; i--) {
    if (score >= levelList[i].minScore) {
      return levelList[i].alias || levelList[i].level
    }
  }

  // 如果没有找到，返回最初的等级
  return defaultLevelName
}
