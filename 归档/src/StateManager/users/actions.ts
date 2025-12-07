import { Invitation, User, UserRoleAllConfig } from "~/entities"
import { EntityId } from "~/utils"

import { Action } from "../store"

/**
 * 设置用户/好友列表
 */
export const setUsers = (items: User[], type: "users" | "friends", updateTime?: number): Action => {
  const newItems = items.reduce((acc, item) => {
    acc[item.id] = item

    return acc
  }, {} as Record<string, User>)
  const actionType = type === "users" ? "SET_USERS" : "SET_FRIENDS"

  return { type: actionType, payload: { objPayload: newItems, arrPayload: items, updateTime } }
}
export function removeManyUser(users: User[]) {
  return { type: "REMOVE_MANY_USER", payload: users }
}
/**
 * 新增某用户
 */
export const addUser = (id: EntityId, properties: Partial<User>, notInsertDB?: boolean): Action => {
  return { type: "ADD_USER", payload: { id, properties, notInsertDB } }
}
/**
 * 更新某用户属性
 */
export const updateUser = (id: EntityId, properties: Partial<User>): Action => {
  return { type: "UPDATE_USER", payload: { id, properties } }
}

/**
 * 删除某用户
 */
export const deleteUser = (id: EntityId): Action => {
  return { type: "DELETE_USER", payload: { id } }
}

/**
 * 更新某用户至黑名单
 */
export const updateBlockedUser = ({ id, user, blocked }: { id: EntityId; user: User; blocked: boolean }): Action => {
  return { type: "UPDATE_BLOCKED_USER", payload: { id, user, blocked } }
}
/**
 * 设置黑名单列表
 */
export const setBlockUsers = (items: User[]): Action => {
  const newItems = items.reduce((acc, item) => {
    // @ts-ignore
    acc[item.friendUserUID] = item

    return acc
  }, {} as Record<string, User>)

  return { type: "SET_BLOCK_USERS", payload: newItems }
}

/**
 * 设置通过关键词搜索用户的结果
 */
export const setSearchUsersByKeyword = (ids: string[] | string): Action => {
  return { type: "SET_SEARCHUSERS_BYKEYWORD", payload: ids }
}

/**
 * 设置好友邀请通知列表
 */
export const setUserNotifications = (userNotifications: Record<EntityId, Invitation>): Action => {
  return {
    type: "SET_USERNOTIFICATIONS",
    payload: userNotifications,
  }
}

// 新增好友邀请通知
export const addUserNotification = (invitation: Invitation): Action => {
  return {
    type: "ADD_USER_NOTIFICATIONS",
    payload: invitation,
  }
}

// 更新好友邀请通知
export const updateUserNotification = (invitation: Invitation): Action => {
  return {
    type: "UPDATE_USER_NOTIFICATIONS",
    payload: invitation,
  }
}

// 更新好友邀请通知为已读
export const updateUserNotificationIsRead = (): Action => {
  return {
    type: "UPDATE_USER_NOTIFICATIONS_ISREAD",
    payload: {},
  }
}

// 删除好友邀请通知
export const deleteUserNotification = (invitation: Invitation): Action => {
  return {
    type: "DELETE_USER_NOTIFICATIONS",
    payload: invitation,
  }
}

/*
 *  更新当前登陆用户的角色
 *
 * */
export const updateCurrentUserRoleConfig = (roleConfig: UserRoleAllConfig): Action<UserRoleAllConfig> => {
  return {
    type: "UPDATE_CURRENT_USER_ROLE",
    payload: roleConfig,
  }
}

// 更新好友邀请通知数量
export const updateUserInvitationsNum = (num: number): Action => {
  return {
    type: "UPDATE_USER_INVITATIONS_NUM",
    payload: num,
  }
}

// 好友邀请通知列表更新时间
export const updateUserInvitationsUpdateTime = (time: string): Action => {
  return {
    type: "UPDATE_USER_INVITATIONS_UPDATE_TIME",
    payload: time,
  }
}
