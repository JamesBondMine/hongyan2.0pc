import { Group, GroupRole, IGroupChatMember } from "~/entities"
import { session } from "~/session"
import { updateGroup } from "~/StateManager"
import { getSettingsDatabase } from "~/thunks"
import { EntityId, getGroupChatLatestUpdateTime, getOneGroupChatById } from "~/utils"

import { groupModule } from "./groupModule"

/**
 * 根据 ID 获取单个群组
 */
export const getGroupById = (id: EntityId): Group => {
  return groupModule.getState().groups[id] as Group
}
/**
 * 根据 ID 异步获取本地单个群组
 */
export const asyncGetGroupById = async (id: EntityId): Promise<Group> => {
  return getGroupById(id) || (await getOneGroupChatById(id))
}

// 根据群id_memberId 获取成员信息 ，尽在撤回时使用
export const getGroupMemberById = (groupMemberId: string): IGroupChatMember => {
  return groupModule.getState().recallGroupIDMembers[groupMemberId]
}

export const getGroupChatMembers = (groupMemberId: string) => {
  return groupModule.getState().groupMembers[groupMemberId]
}

/**
 * 此方法替换为 useGetCurrentGroupMemberRole
 */
// 根据群id 获取当前用户在群组中的角色, 使用时清注意性能问题
export const getGroupByIdCurrentUserMemberRole = (groupId: EntityId): GroupRole | undefined => {
  const group = getGroupById(groupId)

  if (group?.members && Object.keys(group.members).length) {
    return group.members[session.userId]?.role
  }

  return undefined
}

// 获取本地数据最后更新时间
export async function getGroupListUpdateTime() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    const result = await getGroupChatLatestUpdateTime()

    return result ? Number(result) : undefined
  }

  const groupListUpdateTime = groupModule.getState().groupListUpdateTime

  if (groupListUpdateTime) return groupListUpdateTime

  const res = await getSettingsDatabase()?.getById("groupListUpdateTime")

  return (res?.value as unknown as number) || undefined
}

// 更新群聊信息
export function updateGroupInfo({
  groupId,
  properties,
}: {
  groupId: EntityId
  properties: Partial<Group & { updateGroupMembers: boolean }>
}) {
  groupModule.dispatch(updateGroup(groupId, { ...properties }))
}
