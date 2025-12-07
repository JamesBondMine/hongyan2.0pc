import { Draft } from "immer"

import { Action } from "../store"

import {
  handleSetGroups,
  handleSetDeleteGroups,
  handleUpdateGroups,
  handleAddGroup,
  handleSetGroupNotifications,
  handleSetGroupNotificationsUnReadCount,
  handleUpdateGroupNotificationsUnReadCount,
  handleSetMembers,
  handleUpdateMembers,
  handleDeleteMember,
  handleSetGroupListUpdateTime,
  handleSetRecallGroupIDMembers,
  handleSetGroupRobots,
} from "./dispatch"
import { GroupModuleModuleStroe } from "./groupModule"

export function groupReducer(state: Draft<GroupModuleModuleStroe>, action: Action): void {
  switch (action.type) {
    case "SET_GROUPS":
      handleSetGroups(state, action)
      break
    case "ADD_GROUP":
      handleAddGroup(state, action)
      break
    case "DELETE_GROUP":
      handleSetDeleteGroups(state, action)
      break
    case "UPDATE_GROUP":
      handleUpdateGroups(state, action)
      break
    case "SET_GROUPNOTIFICATIONS":
      handleSetGroupNotifications(state, action)
      break
    case "SET_GROUP_NOTIFICATIONS_UNREAD_COUNT":
      handleSetGroupNotificationsUnReadCount(state, action)
      break
    case "UPDATE_GROUP_NOTIFICATIONS_UNREAD_COUNT":
      handleUpdateGroupNotificationsUnReadCount(state, action)
      break
    case "SET_MEMBERS":
      handleSetMembers(state, action)
      break
    case "UPDATE_GROUP_MEMBERS":
      handleUpdateMembers(state, action)
      break
    case "DELETE_MEMBER":
      handleDeleteMember(state, action)
      break
    case "UPDATE_GROUP_LIST_UPDATE_TIME":
      handleSetGroupListUpdateTime(state, action)
      break
    case "SET_RECALL_GROUP_ID_MEMBERS":
      handleSetRecallGroupIDMembers(state, action)
      break
    case "SET_GROUP_ROBOTS":
      handleSetGroupRobots(state, action)
      break
    default:
      break
  }
}
