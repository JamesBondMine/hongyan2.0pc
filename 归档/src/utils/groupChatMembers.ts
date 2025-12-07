import { GroupMember, IGroupChatMember } from "~/entities"

import { EntityId } from "./entity"
import { deleteOneSyncTime, getOneSyncTime, upsertOneSyncTime } from "./syncTime"

// 插入单个，可插入，可更新
export async function upsertOneGroupChatMember(data: Partial<IGroupChatMember>) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneGroupChatMember(data)
    } catch (error) {
      return { message: `插入单个失败: ${error}`, success: false }
    }
  }
}

// 批量插入
export async function addManyGroupChatMembers(data: IGroupChatMember[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.addManyGroupChatMembers(data)
    } catch (error) {
      return { message: `批量插入失败: ${error}`, success: false }
    }
  }
}

// 批量更新
export async function updateManyGroupChatMembers(data: IGroupChatMember[], updateFields?: string[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateManyGroupChatMembers(data, updateFields)
    } catch (error) {
      return { message: `批量更新失败: ${error}`, success: false }
    }
  }
}

// 批量更新字段
export async function updateManyGroupChatMemberFields(
  data: Partial<IGroupChatMember>,
  groupId: EntityId,
  userIds: EntityId[],
) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateManyGroupChatMemberFields(data, {
        groupId,
        userId: userIds,
      })
    } catch (error) {
      return { message: `批量更新字段失败: ${error}`, success: false }
    }
  }
}

// 获取单个
export async function getOneGroupChatMemberById(
  groupId: EntityId,
  userId: EntityId,
): Promise<IGroupChatMember | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      const oneMember = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getOneGroupChatMember(
        {
          groupId,
          userId,
        },
        [],
      )

      if (oneMember) return { ...oneMember, id: oneMember.userId }

      return undefined
    } catch (error) {
      return undefined
    }
  }
}

// 获取列表
export async function getAllGroupChatMembers(
  groupId: EntityId,
  limit?: number,
): Promise<IGroupChatMember[] | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      const manyMembers = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getAllGroupChatMembers({ groupId }, limit, [])

      if (manyMembers) return manyMembers.map((member) => ({ ...member, id: member.userId }))

      return undefined
    } catch (error) {
      return undefined
    }
  }
}

// 设置列表增量更新时间
export function setGroupChatMemberLatestSyncTime(groupId: EntityId, syncTime: string) {
  return upsertOneSyncTime(`groupChatMembersDB_${groupId}`, syncTime)
}

// 获取列表最新更新时间
export function getGroupChatMemberLatestUpdateTime(groupId: EntityId) {
  return getOneSyncTime(`groupChatMembersDB_${groupId}`)
}

// 删除列表更新时间
export function deleteGroupChatMemberLatestUpdateTime(groupId: EntityId) {
  return deleteOneSyncTime(`groupChatMembersDB_${groupId}`)
}

// 批量删除群用户
export async function deleteGroupChatMember(groupId: EntityId, userIds: EntityId[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteManyGroupChatMembers({ groupId, userId: userIds })
    } catch (error) {
      return { message: `删除单个失败: ${error}`, success: false }
    }
  }
}

// 批量删除群所有用户
export async function deleteManyGroupChatMembersByGroupId(groupId: EntityId) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteManyGroupChatMembers({ groupId })
    } catch (error) {
      return { message: `批量删除失败: ${error}`, success: false }
    }
  }
}

// 获取群中所有成员数量
export async function countGroupChatMembersByGroupId(groupId: EntityId): Promise<number | undefined> {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    return window.__ELECTRON_CONTEXT_DB_BRIDGE__.countGroupChatMembers({ groupId })
  }
}

// 更新群成员数据
export async function updateGroupChatMembers(groupId: EntityId, members: GroupMember[]) {
  if (members.length) {
    const updateMembers: IGroupChatMember[] = members.map((member) => {
      const { id: userId, ...memberOthers } = member

      return {
        ...memberOthers,
        id: String(groupId) + String(userId),
        groupId,
        userId,
      }
    })

    await updateManyGroupChatMembers(updateMembers)
  }
}

// 设置增量更新时间
export function setMemberActivityScoreSyncTime(groupId: string, syncTime: string) {
  return upsertOneSyncTime(`memberActivityScore_${groupId}`, syncTime)
}

// 获取最新更新时间
export function getMemberActivityScoreLatestUpdateTime(groupId: string) {
  return getOneSyncTime(`memberActivityScore_${groupId}`)
}

// 删除更新时间
export function deleteMemberActivityScoreLatestUpdateTime(groupId: string) {
  return deleteOneSyncTime(`memberActivityScore_${groupId}`)
}
