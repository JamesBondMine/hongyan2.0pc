import { Draft } from "immer"
import { cloneDeep } from "lodash"

import { buildConversationId } from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import { session } from "~/session"
import { conversationModule, deleteConversation } from "~/StateManager"
import { getGroupsDatabase } from "~/thunks"
import {
  deleteGroupChatMember,
  deleteGroupChatMemberLatestUpdateTime,
  deleteManyGroupChatMembersByGroupId,
  deleteOneGroupChat,
  EntityId,
  setGroupChatLatestUpdateTime,
  updateManyGroupChatFields,
  updateManyGroupChatMemberFields,
  upsertOneGroupChat,
} from "~/utils"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"

import { clearMessageConversation, deleteCurMessage, messagesModule } from "../messages"
import { Action } from "../store"

import { GroupModuleModuleStroe } from "./groupModule"

/**
 *  群列表
 * @param state
 * @param action
 */
export const handleSetGroups = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  const { objPayload } = action.payload
  state.groups = objPayload || {}
}

/**
 *  删除单个群
 * @param state
 * @param action
 */
export const handleSetDeleteGroups = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  const { id, clientTime } = action.payload

  if (state.groups[id]) {
    delete state.groups[id]
    // 会话ID
    const conversationId = buildConversationId(CONVERSATION_TYPE.GROUP, id)
    // 触发删除会话
    conversationModule.dispatch(deleteConversation(conversationId))
    messagesModule.dispatch(clearMessageConversation({ conversationId }))
  }

  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    // 删除群聊
    deleteOneGroupChat(id)

    // 数据更新完毕，设置更新时间
    if (clientTime) {
      setGroupChatLatestUpdateTime(clientTime)
    }

    // 删除群聊对应群成员
    deleteManyGroupChatMembersByGroupId(id)

    return
  }
}

/**
 *  新增群
 * @param state
 * @param action
 */
export const handleAddGroup = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  const { id, group } = action.payload
  const { members, ...groupInfo } = group

  state.groups[id] = groupInfo
  // state.groupMembers = members

  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    // 新增群
    upsertOneGroupChat({ ...group })
    // 数据更新完毕，设置更新时间
    // setGroupChatLatestUpdateTime(String(Date.now()))

    return
  }

  void getGroupsDatabase()?.upsertOne(group)
}

/**
 *  更新群
 * @param state
 * @param action
 */
export const handleUpdateGroups = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  const { id, properties } = action.payload
  const { updateGroupMembers, ...updateGroup } = properties

  const prevGroupInfo = state.groups[id]
  let newGroupInfo = { ...updateGroup }

  if (prevGroupInfo) {
    newGroupInfo = { ...state.groups[id], ...updateGroup }
  } else {
    delayLogReport(
      "更新群组时,发现状态管理中没有此群组，若没id或name或avatar时，不进行更新",
      { content: newGroupInfo, currUserId: session.userId },
      LOG_TYPE.CUSTOM,
    )

    if (!newGroupInfo.id || !newGroupInfo.name || !newGroupInfo.avatar) {
      return
    }
  }

  state.groups[id] = newGroupInfo

  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    // 更新群
    updateManyGroupChatFields(cloneDeep(newGroupInfo), [id])

    return
  }
}

/**
 *  设置群邀请通知列表
 * @param state
 * @param action
 */
export const handleSetGroupNotifications = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  state.groupNotifications = action.payload
}

/**
 *  设置群邀请通知未读数
 * @param state
 * @param action
 */
export const handleSetGroupNotificationsUnReadCount = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  state.groupNotificationsUnReadMessage = action.payload
}

/**
 *  更新群邀请通知未读数
 * @param state
 * @param action
 */
export const handleUpdateGroupNotificationsUnReadCount = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  const unReadCount = state.groupNotificationsUnReadMessage.unReadCount + action.payload.unReadCount
  state.groupNotificationsUnReadMessage = {
    ...action.payload,
    unReadCount,
  }
}

/**
 *  设置群成员
 * @param state
 * @param action
 */
export const handleSetMembers = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  const { groupId, members, resetMember } = action.payload

  if (resetMember) {
    state.groupMembers = members
  } else {
    const groupMembers = Object.values(state.groupMembers)

    if (groupMembers.length && groupMembers[0].groupId === groupId) {
      Object.assign(state.groupMembers, members)
    } else {
      state.groupMembers = members
    }
  }

  // if (resetMember) {
  //   state.groupMembers = members

  //   return
  // }

  // state.groupListUpdateTime = Date.now()

  // const membersArr: GroupMember[] = Object.values(members)

  // if (membersArr.length && membersArr[0]?.groupId === groupId) {
  //   state.groupMembers = { ...state.groupMembers, ...members }
  // }

  // 更新群成员
  // if (membersArr.length) {
  //   const updateMembers = membersArr.map((member) => {
  //     const { id: userId, ...memberOthers } = member

  //     return {
  //       ...memberOthers,
  //       id: String(groupId) + String(userId),
  //       groupId,
  //       userId,
  //     }
  //   }) as IGroupChatMember[]

  //   updateManyGroupChatMembers(updateMembers)
  // }
}

/**
 *  更新群成员
 * @param state
 * @param action
 */
export const handleUpdateMembers = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  const {
    groupId,
    memberUpdates: { memberIds, properties, operatorId },
  } = action.payload

  // state.groupListUpdateTime = Date.now()

  // 通用函数用于合并属性
  const mergeProperties = (memberId: EntityId) => {
    if (state.groupMembers[memberId]) {
      state.groupMembers[memberId] = { ...state.groupMembers[memberId], ...properties }
    } else {
      state.groupMembers[memberId] = properties
    }
  }

  let updatedMemberIds = []

  if (Array.isArray(memberIds)) {
    // 更新多个成员的角色
    memberIds.forEach(mergeProperties)
    updatedMemberIds = memberIds
  } else {
    // 更新单个成员的角色
    mergeProperties(memberIds)
    updatedMemberIds = [memberIds]
  }

  // 如果存在操作者ID且操作者在成员列表中，则更新操作者的角色
  if (operatorId && state.groupMembers[operatorId]) {
    state.groupMembers[operatorId].role = "MEMBER"
  }

  // sqlite：更新数据
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    // 批量更新群成员信息
    updateManyGroupChatMemberFields(properties, groupId, updatedMemberIds)

    // 如果存在操作者ID且操作者在成员列表中，则更新操作者的角色
    if (operatorId) {
      // 更新单个成员
      updateManyGroupChatMemberFields({ role: "MEMBER" }, groupId, [operatorId])
    }

    return
  }
}

// 删除群成员
export const handleDeleteMember = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  const { groupId, memberIds, clientTime } = action.payload

  // state.groupListUpdateTime = Date.now()

  memberIds.forEach((memberId: EntityId) => {
    delete state.groupMembers[memberId]
  })

  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    // 删除群成员
    deleteGroupChatMember(groupId, memberIds)

    return
  }

  // 删除本地存储中
  if (memberIds.includes(session.userId)) {
    // 注释 deleteConversationByMenber（无用？）, 否则删除群成员后会删除当前会话
    // deleteConversationByMenber()

    // 重置当前状态
    state.groupMembers = {}
    deleteCurMessage(groupId)

    if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
      // 删除群聊
      deleteOneGroupChat(groupId)

      // 数据更新完毕，设置更新时间
      if (clientTime) {
        setGroupChatLatestUpdateTime(clientTime)
      }

      // 删除群聊对应群成员
      deleteManyGroupChatMembersByGroupId(groupId)
      // 删除群成员更新时间
      deleteGroupChatMemberLatestUpdateTime(groupId)

      return
    } else {
      // void getGroupsDatabase()?.removeOne(groupId)
    }

    // void getConversationMessageDatabase()?.removeOne(groupId)
  }

  // 提取成员列表以便稍后更新数据库
  // const updatedMembers = state.groups[groupId]?.members
  // delete updatedMembers[memberId]
  // void getGroupsDatabase()?.updateOne({ id: groupId, changes: { members: updatedMembers } })
}

// 设置群列表增量更新的时间
export const handleSetGroupListUpdateTime = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  state.groupListUpdateTime = action.payload
  // getSettingsDatabase()?.setOne({ id: "groupListUpdateTime", value: action.payload })
}

// 群消息撤回，相关的群成员 groupId
export const handleSetRecallGroupIDMembers = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  const { groupMemberId, member } = action.payload
  state.recallGroupIDMembers[groupMemberId] = member
}

/**
 *  设置群机器人
 * @param state
 * @param action
 */
export const handleSetGroupRobots = (state: Draft<GroupModuleModuleStroe>, action: Action) => {
  const { robots, isMix } = action.payload

  if (isMix) {
    state.groupRobots = { ...state.groupRobots, ...robots }

    return
  }

  state.groupRobots = robots
}
