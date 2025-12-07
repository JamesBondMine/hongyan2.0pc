import { Draft } from "immer"

import { Action } from "../store"

import {
  deleteFriend,
  handleAddKey,
  handleAddUser,
  handleAddUserNotification,
  handleDeleteKey,
  handleDeleteUser,
  handleDelteUserNotification,
  handleSetBlockedUsers,
  handleSetFriend,
  handleSetSearchUsersByKeyword,
  handleSetUser,
  handleSetUserNotifications,
  handleUpdateBlockedUser,
  handleUpdateCurrentUserRole,
  handleUpdateUser,
  handleUpdateUserInvitationsNum,
  handleUpdateUserInvitationsUpdateTime,
  handleUpdateUserNotification,
  handleUpdateUserNotificationIsRead,
} from "./dispatch"
import { UserModuleState } from "./userModule"

/**
 * 用户模块的 reducer 函数
 *
 * @param {Draft<UserModuleState>} state - 草稿状态
 * @param {Action} action - 动作对象
 */
export function userReducer(state: Draft<UserModuleState>, action: Action) {
  switch (action.type) {
    case "SET_USERS":
      handleSetUser(state, action)
      break
    case "ADD_USER":
      handleAddUser(state, action)
      break
    case "UPDATE_USER":
      handleUpdateUser(state, action)
      break
    case "DELETE_USER":
      handleDeleteUser(state, action)
      break
    case "SET_FRIENDS":
      handleSetFriend(state, action)
      break
    case "UPDATE_BLOCKED_USER":
      handleUpdateBlockedUser(state, action)
      break
    case "SET_BLOCK_USERS":
      handleSetBlockedUsers(state, action)
      break
    case "SET_SEARCHUSERS_BYKEYWORD":
      handleSetSearchUsersByKeyword(state, action)
      break
    case "SET_USERNOTIFICATIONS":
      handleSetUserNotifications(state, action)
      break
    case "ADD_USER_NOTIFICATIONS":
      handleAddUserNotification(state, action)
      break
    case "UPDATE_USER_NOTIFICATIONS":
      handleUpdateUserNotification(state, action)
      break
    case "ADD_READ_KEY":
      handleAddKey(state, action)
      break
    case "DELETE_READ_KEY":
      handleDeleteKey(state, action)
      break
    case "DELETE_USER_NOTIFICATIONS":
      handleDelteUserNotification(state, action)
      break
    case "UPDATE_USER_NOTIFICATIONS_ISREAD":
      handleUpdateUserNotificationIsRead(state, action)
      break
    case "UPDATE_CURRENT_USER_ROLE":
      handleUpdateCurrentUserRole(state, action)
      break
    case "REMOVE_MANY_USER":
      deleteFriend(state, action)
      break
    case "UPDATE_USER_INVITATIONS_NUM":
      handleUpdateUserInvitationsNum(state, action)
      break
    case "UPDATE_USER_INVITATIONS_UPDATE_TIME":
      handleUpdateUserInvitationsUpdateTime(state, action)
      break
    default:
      break
  }
}
