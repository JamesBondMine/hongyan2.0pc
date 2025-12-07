import i18n from "i18next"
import { useCallback, useContext, useEffect, useRef, useState } from "react"

import {
  type Group,
  type GroupAnnouncementPopup,
  type GroupMember,
  type IGroup,
  type IGroupChatMember,
  parseConversationId,
} from "~/entities"
import { LANG } from "~/i18n"
import { CONVERSATION_TYPE } from "~/proto"
import { ConversationContext } from "~/Provider/ConversationProvider"
import { session } from "~/session"
import { groupModule, setMembers, updateGroup, useCurrentUser, useGroupModel, useUserModel } from "~/StateManager"
import { useAppSelector } from "~/store"
import {
  EntityId,
  getAllGroupChatMembers,
  getAllGroupChats,
  getMembersArrToObj,
  getMemberSort,
  getOneGroupChatById,
  getOneGroupChatMemberById,
} from "~/utils"

/**
 * 返回群组
 *
 * @param id 群组 ID
 *
 * @returns 群组或 undefined
 */
// export const useGroup = (id: EntityId | undefined) => {
export const useGetGroupById = (id: EntityId | undefined) => {
  const [group, setGroup] = useState<IGroup>()
  const groups = useGroupModel("groups")
  const _prevGroupRef = useRef<IGroup | undefined>()

  const isSameGroup = (a?: IGroup, b?: IGroup) => {
    if (!a && !b) return true

    if (!a || !b) return false

    return (
      a.id === b.id &&
      a.name === b.name &&
      a.avatar === b.avatar &&
      a.memberCount === b.memberCount &&
      a.groupMuted === b.groupMuted &&
      a.isPrivateChat === b.isPrivateChat &&
      a.isNeedVerify === b.isNeedVerify &&
      a.isShowHistory === b.isShowHistory &&
      a.isMessageInform === b.isMessageInform &&
      a.isShowQrCode === b.isShowQrCode &&
      a.isActiveEnabled === b.isActiveEnabled &&
      a.doNotDisturbed === b.doNotDisturbed &&
      a.remainingTime === b.remainingTime &&
      a.isNetCall === b.isNetCall &&
      a.currentUserRole === b.currentUserRole &&
      a.announcement?.id === b.announcement?.id
    )
  }

  useEffect(() => {
    getGroupInfo()
  }, [id, groups])

  async function getGroupInfo() {
    try {
      if (!id) {
        _prevGroupRef.current = undefined

        return setGroup(undefined)
      }

      if (groups[id]) {
        const g = groups[id]

        if (!_prevGroupRef.current || !isSameGroup(_prevGroupRef.current, g)) {
          _prevGroupRef.current = g

          return setGroup(g)
        }

        return
      }

      const getGroupRes = await getOneGroupChatById(id)

      if (getGroupRes) {
        // 更新状态
        groupModule.dispatch(updateGroup(id, getGroupRes))

        if (!_prevGroupRef.current || !isSameGroup(_prevGroupRef.current, getGroupRes)) {
          _prevGroupRef.current = getGroupRes

          return setGroup(getGroupRes)
        }

        return
      }

      return
    } catch (error) {
      return setGroup(undefined)
    }
  }

  return group
  // return useMemo(() => (id ? groups[id] : undefined), [groups, id])
}

/**
 * 返回通过 ID 读取群组的函数
 *
 * @returns 通过 ID 读取群组的函数
 */
export const useGetGroup = () => {
  const groups = useGroupModel("groups")

  return useCallback((id?: EntityId) => (id ? groups[id] : undefined), [groups])
}

/**
 * 返回群组列表
 *
 * @returns 返回群组列表或 undefined
 */
export const useGroups = () => {
  const [groupChats, setGroupChats] = useState<Group[]>([])
  const groups = useGroupModel("groups")

  useEffect(() => {
    getGroupChats()
  }, [groups])

  async function getGroupChats() {
    try {
      const allGroups = Object.values(groups)

      if (allGroups.length) {
        return setGroupChats(allGroups as Group[])
      }

      const getAllGroupsRes = (await getAllGroupChats()) as Group[]

      if (getAllGroupsRes) {
        return setGroupChats(getAllGroupsRes)
      }
    } catch (error) {
      console.log(error)
    }
  }

  return groupChats
  // const groups = useGroupModel("groups")
  // return Object.values(groups)
}

/**
 * 返回消息群公告模态框
 *
 * @returns 群公告模态框或 undefined
 */
export const useGroupAnnouncementDetailsModal = () => {
  const { groupMap } = useContext(ConversationContext)
  // const groupMap = useGroupModel("groups")

  return useAppSelector<GroupAnnouncementPopup | undefined>((state) => {
    const groupId = state.groups["groupAnnouncementDetailsModal"]?.["id"]
    const groupInfomation = groupId && groupMap?.[groupId]

    if (groupInfomation) {
      return { entity: groupInfomation }
    }
  })
}

/**
 * 返回群用户详情
 * @param groupId 要判断的群id，userId 用户id
 *
 * @returns 用户权限
 */
export const useGetGroupMember = (groupId?: EntityId, userId?: EntityId) => {
  const [member, setMember] = useState<GroupMember>()

  useEffect(() => {
    getGroupMember()
  }, [groupId, userId])

  async function getGroupMember() {
    try {
      if (!groupId || !userId) {
        return setMember(undefined)
      }

      const groupMemberRes = await getOneGroupChatMemberById(groupId, userId)

      if (groupMemberRes) {
        return setMember(groupMemberRes)
      }

      setMember(undefined)
    } catch (error) {
      console.log(error)
    }
  }

  return member
}

/**
 * 返回群用户权限
 * @param groupId 要判断的群id，userId 用户id
 *
 * @returns 用户权限
 */
export const useGetGroupMemberRole = (groupId?: EntityId, userId?: EntityId) => {
  // const [role, setRole] = useState<GroupRole>()

  // useEffect(() => {
  //   getGroupMemberRole()
  // }, [groupId, userId])

  // async function getGroupMemberRole() {
  //   try {
  //     if (!groupId || !userId) return

  //     const groupMemberRes = await getOneGroupChatMemberById(groupId, userId)

  //     if (groupMemberRes) {
  //       setRole(groupMemberRes.role)
  //     }
  //   } catch (error) {
  //     console.log(error)
  //   }
  // }

  // return role
  return useGetGroupMember(groupId, userId)?.role
}

/**
 * 当前登录用户的群权限
 * @param groupId 要判断的群id
 *
 * @returns 权限
 */
export const useGetCurrentGroupMemberRole = (groupId?: EntityId) => {
  return useGetGroupMemberRole(groupId, session.userId)
}

/**
 * 判断当前登录用户是否是 groupId 对应的群的管理员
 * @param groupId 要判断的群id
 *
 * @returns 是否是管理员
 */
export const useIsGroupAdmin = (groupId?: EntityId): boolean => {
  // const groups = useGroupModel("groups")

  // return groups[groupId]?.members?.[session.userId]?.role === "ADMIN"

  const role = useGetGroupMemberRole(groupId, session.userId)

  return role === "ADMIN"
}

/**
 * 将群组成员映射到详细信息。
 * @param {GroupMember} member - 群组成员对象。
 *
 * @returns {Object} - 返回成员的详细信息，包括 id、头像、昵称等。
 */
// const mapMemberToDetailedInfo = (member: GroupMember & { usersDB?: IUser }) => {
//   const { usersDB, ...memberInfo } = member

//   if (!usersDB || !usersDB.remarks) {
//     return {
//       title: memberInfo.remarks || memberInfo.nickname,
//       ...memberInfo,
//     }
//   }

//   const { remarks, username, nickname } = usersDB

//   return {
//     ...memberInfo,
//     title: remarks || memberInfo.nickname || nickname,
//     remarks,
//     nickname,
//     username,
//   }
// }

/**
 * 获取群组所有成员数据
 * @param groupId  群id
 * @param limit  数量
 * @returns 群组全部成员数据
 */
export const useGetAllGroupMembers = (conversationId: EntityId, limit?: number) => {
  const [allMembers, setAllMembers] = useState<IGroupChatMember[]>()
  const groupMembers = useGroupModel("groupMembers")
  // const groupListUpdateTime = useGroupModel("groupListUpdateTime")
  const currentUser = useCurrentUser()

  useEffect(() => {
    getAllGroupMembersFromLocal()
  }, [conversationId, groupMembers, currentUser])

  // 合并当前用户最新数据
  function mergeUser(members: IGroupChatMember[]) {
    return members.map((item) => {
      if (item.id === currentUser?.id) {
        const { avatar, username, nickname } = currentUser

        return { ...item, avatar, username, userNickname: nickname } as IGroupChatMember
      }

      return item
    })
  }

  async function getAllGroupMembersFromLocal() {
    const [conversationType, targetId] = parseConversationId(conversationId)

    if (conversationType !== CONVERSATION_TYPE.GROUP) return setAllMembers(undefined)

    const groupMembersArr = Object.values(groupMembers)

    if (groupMembersArr.length && groupMembersArr[0].groupId === targetId) {
      const memberSort = getMemberSort(groupMembersArr)
      const resMembers = mergeUser(memberSort)

      return setAllMembers(resMembers)
    }

    try {
      const groupMembersRes = await getAllGroupChatMembers(targetId, limit)

      if (groupMembersRes) {
        const sortMembers = getMemberSort(groupMembersRes)
        const resMembers = mergeUser(sortMembers)
        const resMembersObj = getMembersArrToObj(resMembers)
        groupModule.dispatch(setMembers(targetId, resMembersObj, true))

        return setAllMembers(resMembers)
      }

      return setAllMembers(undefined)
    } catch (error) {
      return setAllMembers(undefined)
    }
  }

  return allMembers
}

/**
 * 替换为 useGetAllGroupMembers
 * 获取群组成员的原始数据。
 * @function
 *
 * @return {Function} - 返回一个函数，该函数接收一个 groupId 作为参数，返回当前用户和群组的所有成员。
 */
export const useRawGetGroupMembers = () => {
  // const groupMap = useGroupModel("groups")
  const users = useUserModel("users")

  /**
   * 将群组成员映射到详细信息。
   * @param {GroupMember} member - 群组成员对象。
   *
   * @returns {Object} - 返回成员的详细信息，包括 id、头像、昵称等。
   */
  const mapMemberToDetailedInfo = (member: GroupMember) => {
    const user = users[member.id]
    // const user = users.get(String(member.id))

    if (!user || !user.username) {
      return {
        title: member.remarks || member.nickname,
        ...member,
      }
    }

    const { id, avatar, nickname, remarks, username } = user

    return {
      ...member,
      id,
      avatar,
      remarks,
      title: remarks || member.nickname || nickname,
      nickname,
      role: member.role,
      username,
    }
  }

  /**
   * 根据 groupId 获取群组的所有成员。
   * @param {EntityId} groupId - 群组的 ID。
   *
   * @returns {Object} - 返回一个对象，其中包含当前用户成员和所有群组成员。
   */
  return useCallback(async (groupId: EntityId) => {
    // const membersOfGroup = groupMap[groupId]?.members || {}
    const membersOfGroup = await getAllGroupChatMembers(groupId)

    if (membersOfGroup) {
      // const groupMembers = membersOfGroup.map(mapMemberToDetailedInfo)

      return {
        currentUserMember: membersOfGroup.find((member) => member.id === session.userId) as GroupMember,
        members: membersOfGroup as GroupMember[],
      }
    }
  }, [])
}

// 系统语言对照表
export const systemLangEnum: {
  [key: string]: string
} = {
  zhCN: "zh", // 中文简体
  zhSG: "zh", // 中文简体（新加坡）
  zhCHT: "cht", // 中文繁体
  zhTW: "cht", // 中文繁体（台湾）
  zhMO: "cht", // 中文繁体（澳门）
  zhHK: "cht", // 中文繁体（香港）
  enUS: "en", // 英语（美国）
  vi: "vi", // 越南语
  viVN: "vi", // 越南语
}

/**
 * 根据系统语言返回群公告内容
 * @param announcement 公告文本
 * @param announcementTranslate 公告翻译
 *
 * @returns 公告内容
 */
export const useGropAnnouncementContent = (announcement: string, announcementTranslate: string) => {
  // 群公告内容
  const [groupAnnouncementContent, setGroupAnnouncementContent] = useState("")

  // 群公告翻译内容
  const getGropAnnouncementContent = async () => {
    let content = announcement
    try {
      if (announcementTranslate) {
        const translateContent = JSON.parse(announcementTranslate)

        // 兼容旧数据结构
        if (typeof translateContent === "object" && Object.keys(translateContent).length > 0) {
          // 处理中文 key 兼容
          let langKey = i18n.language || LANG.enUS

          if (langKey.startsWith("zh")) {
            langKey = "zh"
          }

          content = translateContent[langKey] || translateContent[LANG.enUS] || announcement
        }
      }
    } catch (e) {
      // 解析失败直接返回原文
      content = announcement
    }
    setGroupAnnouncementContent(content)
  }

  useEffect(() => {
    getGropAnnouncementContent()
  }, [announcement, announcementTranslate, i18n.language])

  return groupAnnouncementContent
}
