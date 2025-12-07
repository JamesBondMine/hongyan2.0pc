import type {
  BaseUser,
  Group,
  GroupMember,
  GroupNotifications,
  GroupNotificationsUnReadMessage,
  IGroup,
} from "~/entities"
import { IGroupChatMember } from "~/entities"
import { RobotList } from "~/services/java/biz-sdk/SystemService"
import { Entity, EntityId } from "~/utils"

import { Action } from "../store"

/**
 * 设置群组列表
 */
export const setGroups = (groups: IGroup[]): Action => {
  const newConversations = groups.reduce((acc, item) => {
    acc[item.id] = item

    return acc
  }, {} as Record<string, IGroup>)

  return { type: "SET_GROUPS", payload: { objPayload: newConversations } }
}

/**
 * 删除群组
 */
export const deleteGroup = (id: EntityId, clientTime?: string): Action => {
  return { type: "DELETE_GROUP", payload: { id, clientTime } }
}

/**
 * 添加群组
 */
export const addGroup = (group: Group): Action => {
  return { type: "ADD_GROUP", payload: { id: group.id, group } }
}

/**
 * 更新特定群组
 * updateGroupMembers 单独更新群成员信息结果，用作本地标识使用
 */
export const updateGroup = (id: EntityId, properties: Partial<Group & { updateGroupMembers: boolean }>): Action => {
  return {
    type: "UPDATE_GROUP",
    payload: { id, properties },
  }
}
/**
 * 设置群邀请通知列表
 */
export const setGroupNotifications = (groupNotifications: GroupNotifications[]): Action => {
  const newGroupNotifications = groupNotifications.reduce((acc, item) => {
    acc[item.memreqUuid] = item

    return acc
  }, {} as Record<string, GroupNotifications>)

  return {
    type: "SET_GROUPNOTIFICATIONS",
    payload: newGroupNotifications,
  }
}

/**
 * 设置群邀请通知列表
 */
export const setGroupNotificationsUnReadCount = (
  groupNotificationsMessage: GroupNotificationsUnReadMessage,
): Action => {
  return {
    type: "SET_GROUP_NOTIFICATIONS_UNREAD_COUNT",
    payload: groupNotificationsMessage,
  }
}

/**
 * 设置群邀请通知列表
 */
export const updateGroupNotificationsUnReadCount = (
  groupNotificationsMessage: GroupNotificationsUnReadMessage,
): Action => {
  return {
    type: "UPDATE_GROUP_NOTIFICATIONS_UNREAD_COUNT",
    payload: groupNotificationsMessage,
  }
}

/**
 * 设置群成员
 */
export const setMembers = (
  groupId: EntityId,
  members: Record<EntityId, GroupMember>,
  resetMember?: boolean,
): Action => {
  return { type: "SET_MEMBERS", payload: { groupId, members, resetMember } }
}

/**
 * 更新群組的多個成員的信息。
 */
export const updateMembers = (
  groupId: EntityId,
  memberUpdates: { memberIds: EntityId[] | EntityId; properties: Partial<GroupMember>; operatorId?: EntityId },
): Action => {
  return { type: "UPDATE_GROUP_MEMBERS", payload: { groupId, memberUpdates } }
}

/**
 * 删除群组成員
 */
export const deleteMember = (groupId: EntityId, memberIds: EntityId[], clientTime?: string) => {
  return { type: "DELETE_MEMBER", payload: { groupId, memberIds, clientTime } }
}

// 记录群列表更新时间，用于群列表增量更新
export const updateGroupListUpdateTime = (time: number) => {
  return { type: "UPDATE_GROUP_LIST_UPDATE_TIME", payload: time }
}

// 设置撤回群成员
export const setRecallGroupIDMembers = (groupMemberId: string, member: IGroupChatMember) => {
  return { type: "SET_RECALL_GROUP_ID_MEMBERS", payload: { groupMemberId, member } }
}

/**
 * 设置群机器人
 */
export const setGroupRobot = (robots: Record<EntityId, BaseUser>, isMix?: boolean): Action => {
  return { type: "SET_GROUP_ROBOTS", payload: { robots, isMix } }
}
