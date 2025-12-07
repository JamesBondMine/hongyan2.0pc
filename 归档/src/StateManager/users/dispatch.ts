import { EntityId } from "@reduxjs/toolkit"
import { format } from "date-fns"
import { Draft } from "immer"
import { isUndefined } from "lodash"

import { emitUserCardOnOfflineEventListener } from "~/App/Panel/friendGroups/event"
import { User, UserRoleAllConfig } from "~/entities"
import { getUsersDatabase } from "~/thunks"
import {
  deleteManyUsers,
  deleteOneUser,
  getOneUserById,
  updateManyUserFields,
  updateManyUsers,
  upsertOneUser,
} from "~/utils"

import { Action } from "../store"

import { addUser } from "./actions"
import { userModule, UserModuleState } from "./userModule"

/**
 * 设置用户列表的处理函数
 *
 * @param {Draft<UserModuleState>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleSetUser = (state: Draft<UserModuleState>, action: Action): void => {
  const { objPayload, arrPayload } = action.payload
  state.users = objPayload
}

/**
 * 新增某用户的处理函数
 *
 * @param {Draft<UserModuleState>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleAddUser = (state: Draft<UserModuleState>, action: Action): void => {
  const { id, properties, notInsertDB } = action.payload

  if (!id || !properties) return

  if (state.users[id]) {
    state.users[id] = { ...state.users[id], ...properties }
  } else {
    state.users[id] = properties
  }

  if (notInsertDB) {
    return
  }

  // sqlite: 新增单个用户
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    // 更新本地数据
    upsertOneUser({ ...properties })
    // 设置更新时间
    // setUserLatestUpdateTime(String(Date.now()))

    return
  }

  getUsersDatabase()?.upsertOne({ ...properties })
}

/**
 * 更新某用户属性的处理函数
 *
 * @param {Draft<UserModuleState>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleUpdateUser = async (state: Draft<UserModuleState>, action: Action): Promise<void> => {
  const { id, properties } = action.payload

  if (!id || !properties) return

  if (!state.users[id]) {
    const resUser = await getOneUserById(id)

    if (resUser) {
      userModule.dispatch(addUser(id, Object.assign(resUser, properties), true))
    }
  } else {
    state.users[id] = { ...state.users[id], ...properties }
  }

  // sqlite: 更新单个用户
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    // 更新本地数据
    upsertOneUser({ id, ...properties }).then(() => {
      // 更新分组在线数据
      emitUserCardOnOfflineEventListener()
    })

    return
  }

  getUsersDatabase()?.upsertOne({ id, ...properties })
}

/**
 * 删除某用户的处理函数
 *
 * @param {Draft<UserModuleState>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleDeleteUser = (state: Draft<UserModuleState>, action: Action): void => {
  const { id } = action.payload

  if (state.users[id]) {
    delete state.users[id]
  }

  // sqlite: 删除单个用户
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    // 更新本地数据
    deleteOneUser(id)
    // 只更新为非好友，不删除用户
    // updateManyUserFields({ status: 0 }, [id])
    // 设置更新时间
    // setUserLatestUpdateTime(String(Date.now()))

    return
  }

  getUsersDatabase()?.removeOne(id)
}

/**
 * 更新好友列表的处理函数
 * @param {Draft<UserModuleState>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleSetFriend = (state: Draft<UserModuleState>, action: Action): void => {
  const { objPayload, arrPayload, updateTime } = action.payload

  if (objPayload && Object.keys(objPayload).length) {
    state.friends = objPayload

    for (const friendId in state.friends) {
      if (!state.users[friendId]) {
        state.users[friendId] = state.friends[friendId]
      }
    }
  }

  // sqlite: 更新好友列表
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    // 更新本地数据
    updateManyUsers(arrPayload)
    // 设置更新时间
    // setUserLatestUpdateTime(String(Date.now()))

    return
  }

  if (updateTime) {
    state.friendListUpdateTime = updateTime
    arrPayload.push({ id: "friendListUpdateTime", friendListUpdateTime: updateTime })
  }

  getUsersDatabase()?.upsertMany(arrPayload)
}

// 删除好友
export function deleteFriend(state: Draft<UserModuleState>, action: Action<User[]>) {
  const deleteFriend = action.payload

  if (deleteFriend && deleteFriend.length) {
    const deleteFriendIds: EntityId[] = []

    deleteFriend?.forEach((user) => {
      deleteFriendIds.push(user.id)
      delete state.friends[user.id]
      delete state.users[user.id]
    })

    // sqlite: 更新好友列表
    if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
      // 更新本地数据
      deleteManyUsers(deleteFriendIds)
      // 只更新为非好友，不删除用户
      // updateManyUserFields({ status: 0 }, deleteFriendIds)
      // 设置更新时间
      // setUserLatestUpdateTime(String(Date.now()))

      return
    }

    getUsersDatabase()?.removeMany(deleteFriendIds)
  }
}

/**
 * 更新某用户是否进入黑名单的处理函数
 *
 * @param {Draft<UserModuleState>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleUpdateBlockedUser = (state: Draft<UserModuleState>, action: Action): void => {
  const { id, user, blocked } = action.payload

  // console.log(action.payload)

  // if (users[id]) {
  //   users[id].blocked = blocked
  //   friends[id].blocked = blocked
  //   blocked ? (blockUsers[id] = users[id]) : delete blockUsers[id]
  //   getUsersDatabase()?.upsertOne({ ...state.users[id], blocked })

  //   // sqlite: 更新单个好友
  //   upsertOneUser({ ...state.users[id], blocked })
  // }

  const updateUser = { ...(state.users[id] ? state.users[id] : user), blocked }
  state.users[id] = updateUser
  state.friends[id] = updateUser
  state.blockUsers[id] = updateUser

  if (!blocked) {
    delete state.blockUsers[id]
  }

  // if (state.users.get(id)) {
  //   state.users.update(id, { blocked })
  // } else {
  //   state.users.set(id, updateUser)
  // }

  // if (state.friends.get(id)) {
  //   state.friends.update(id, { blocked })
  // } else {
  //   state.friends.set(id, updateUser)
  // }

  // state.blockUsers.set(id, updateUser)

  // if (!blocked) state.blockUsers.delete(id)

  // sqlite: 更新单个好友
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    // 更新本地数据
    updateManyUserFields({ blocked }, { id })
    // 设置更新时间
    // setUserLatestUpdateTime(String(Date.now()))

    return
  }

  getUsersDatabase()?.upsertOne(updateUser)
}
/**
 * 设置黑名单的处理函数
 *
 * @param {Draft<UserModuleState>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleSetBlockedUsers = (state: Draft<UserModuleState>, action: Action): void => {
  state.blockUsers = action.payload || {}

  // sqlite: 更新黑名单
  if (action.payload) {
    // 更新本地数据
    updateManyUserFields({ blocked: true }, { id: Object.keys(action.payload) })
    // 设置更新时间
    // setUserLatestUpdateTime(String(Date.now()))
  }
}

/**
 * 通过关键词搜索用户,搜索到的用户列表的函数
 *
 * @param {Draft<UserModuleState>} state - 草稿状态
 * @param {Action} action - 动作对象
 *
 * @returns {void}
 */
export const handleSetSearchUsersByKeyword = (state: Draft<UserModuleState>, action: Action): void => {
  state.searchUsersResultId = action.payload || undefined
}

/**
 *  设置好友邀请通知列表
 * @param state
 * @param action
 */
export const handleSetUserNotifications = (state: Draft<UserModuleState>, action: Action): void => {
  const { payload } = action
  for (const key in payload) {
    // if (Object.prototype.hasOwnProperty.call(payload, key)) {
    //   payload[key].type = null
    // }
    payload[key].type = null
  }
  state.userNotifications = payload
  // const newPayload = Object.keys(action.payload).map((key) => {
  //   return {
  //     ...action.payload[key],
  //     type: null,
  //   }
  // })

  // getInvitationsDatabase()?.setAll(newPayload)
}
export const handleAddKey = (state: Draft<UserModuleState>, { payload }: Action): void => {
  if (!state.readList.includes(payload)) {
    state.readList.push(payload)

    localStorage.setItem("readList", JSON.stringify(state.readList))
  }
}
export const handleDeleteKey = (state: Draft<UserModuleState>, { payload }: Action): void => {
  state.readList = state.readList.filter((e) => e !== payload)
  // localStorage.setItem("readList", JSON.stringify(state.readList))
}

// 新增好友邀请通知
export const handleAddUserNotification = (state: Draft<UserModuleState>, action: Action) => {
  const payload = action.payload
  payload.type = null

  state.userNotifications[payload.id] = payload
}

// 更新好友邀请通知
export const handleUpdateUserNotification = (state: Draft<UserModuleState>, action: Action) => {
  const payload = action.payload

  state.userNotifications[payload.id] = { ...state.userNotifications[payload.id], ...payload }
}

// 更新好友邀请通知为已读
export const handleUpdateUserNotificationIsRead = (state: Draft<UserModuleState>, action: Action) => {
  const invitations = state.userNotifications
  const dateNow = format(new Date(), "yyyy-MM-dd HH:mm:ss")

  Object.keys(invitations).forEach((itemId) => {
    state.userNotifications[itemId].readTime = dateNow
  })
}

// 删除好友邀请通知
export const handleDelteUserNotification = (state: Draft<UserModuleState>, action: Action) => {
  const payload = action.payload

  if (state.userNotifications[payload.id]) {
    delete state.userNotifications[payload.id]
  }
}

export const handleUpdateCurrentUserRole = (state: Draft<UserModuleState>, action: Action<UserRoleAllConfig>) => {
  state.currentUserRoleConfig = action.payload
}

// 更新好友邀请通知数
export const handleUpdateUserInvitationsNum = (state: Draft<UserModuleState>, action: Action<number>) => {
  if (isUndefined(action.payload)) return

  state.userInvitationsNum = action.payload
}

// 好友邀请通知列表更新时间
export const handleUpdateUserInvitationsUpdateTime = (state: Draft<UserModuleState>, action: Action<string>) => {
  state.userInvitationsUpdateTime = action.payload
}
