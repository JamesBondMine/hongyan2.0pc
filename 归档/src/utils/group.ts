import { GroupRole, GroupStatus, IGroupChatMember } from "~/entities"
import { QueryListByGroupIdResponse } from "~/services/java/biz-sdk/GroupMemberService"

import { EntityId } from "./entity"
import { initialLetter } from "./pinyin"

/**
 * 根据群状态返回对应的状态名称
 *
 * @param {number} status -  0 代表 BANNED 1 代表 NORMAL，2 代表 DELETED.
 *
 * @returns {string} - 返回对应的角色名称.
 */
export const getGroupStatus = (status: number): GroupStatus => {
  const statusName: Record<number, GroupStatus> = {
    2: "DELETED", // 已删除
    1: "NORMAL", // 正常
    0: "BANNED", // 封禁
  }

  return statusName[status]
}

/**
 * 根据用户角色编号获取对应的角色名称
 *
 * @param {number} role - 用户角色编号，2 代表 OWNER，1 代表 ADMIN，其他值代表 MEMBER.
 *
 * @returns {string} - 返回对应的角色名称.
 */
export const getRoleName = (role: number): GroupRole => {
  const roleName: Record<number, GroupRole> = {
    2: "OWNER", // 群主
    1: "ADMIN", // 管理员
    0: "MEMBER", // 普通群成员
  }

  return roleName[role]
}

/**
 * 根据用户角色抿成获取对应的角色标号
 *
 * @param {string} role - 用户角色编号，2 代表 OWNER，1 代表 ADMIN，其他值代表 MEMBER.
 *
 * @returns {number} - 返回对应的角色标号
 */
export const getRoleNumber = (role: GroupRole): number => {
  const roleNumber: Record<GroupRole, number> = {
    OWNER: 2, // 群主
    ADMIN: 1, // 管理员
    MEMBER: 0, // 普通群成员
  }

  return roleNumber[role]
}

/**
 * 判断是否是普通群成员.
 *
 * @param {number} role - 用户角色编号，MEMBER 代表普通群成员，ADMIN 代表管理员，OWNER 代表群主.
 *
 * @returns {boolean} - 如果是普通群成员，返回 `true`，否则返回 `false`.
 */
export const isRegularMember = (role: GroupRole): boolean => role === "MEMBER"

// export const isOwner = (role: GroupRole): boolean => role === "OWNER"

/**
 * 判断是否是群主
 */
// export const isOwner = (groupId: EntityId, userId?: EntityId) =>
//   groupModule.getState().groups[groupId]?.members?.[userId ?? session.userId]?.role === "OWNER"

/**
 * 将群组成员映射到详细信息。
 * @param member 群成员
 * @returns 返回成员的详细信息
 */
export const mapMemberToDetailedInfo = (member: IGroupChatMember) => {
  const { remarks, nickname, userNickname } = member

  return {
    ...member,
    title: remarks || nickname || userNickname,
  }
}

/**
 * 将群组成员按照权限排序
 * @param  members 群成员
 * @returns 返回成员的排序结果
 */
export const getMemberSort = (members: IGroupChatMember[]) => {
  return members.map(mapMemberToDetailedInfo).sort((a, b) => {
    // 先比较 role
    if (a.role !== b.role) return getRoleNumber(b.role) - getRoleNumber(a.role)

    // role 相同，再比较 onlineStatus
    // 如果 b.onlineStatus 是 true, a.onlineStatus 是 false 或 undefined，b 排前
    if (!a.onlineStatus && b.onlineStatus) return 1

    // role 相同，再比较 onlineStatus
    if (a.onlineStatus) {
      if (!b.onlineStatus) {
        // 如果 a.onlineStatus 是 true, b.onlineStatus 是 false 或 undefined，a 排前
        return -1
      } else {
        // 相同不移动
        return 0
      }
    }

    // 如果都为 false 或 undefined，按名称排序
    return initialLetter(a.title as string).localeCompare(initialLetter(b.title as string))
  })
}

/**
 * 将群组成员数组转为 id 为键名的对象
 * @param  members 群成员
 * @returns 返回成员的排序结果
 */
export const getMembersArrToObj = (members: IGroupChatMember[]) => {
  return members.reduce((resObj, item) => {
    resObj[item.id] = item

    return resObj
  }, {} as Record<EntityId, IGroupChatMember>)
}

/**
 * 返回已删除成员和新增成员
 * @param  members 群成员
 * @returns 返回成员数组
 */
export const filterMembersArrNoDel = (members: QueryListByGroupIdResponse["items"]) => {
  return members.reduce(
    (acc, item) => {
      item.isDel === "1" ? acc.delMembers.push(item) : acc.addMembers.push(item)

      return acc
    },
    { addMembers: [] as typeof members, delMembers: [] as typeof members },
  )
}

/**
 * 格式化群成员信息
 * @param groupId 群 id
 * @param members 群成员
 * @returns 格式化群成员信息
 */
export const formatGroupMember = (groupId: EntityId, members: QueryListByGroupIdResponse["items"]) => {
  return members.reduce((prev, currentMember) => {
    prev[currentMember.userUid] = {
      id: currentMember.userUid,
      groupId,
      userId: currentMember.userUid,
      muted: false,
      username: currentMember.userName,
      nickname: currentMember.nicknameInGroup,
      userNickname: currentMember.userNickname,
      remarks: currentMember.remarks,
      avatar: currentMember.userAvatar,
      role: getRoleName(currentMember.role),
      roleId: currentMember.roleId,
      roleName: currentMember.roleName,
      roleNameEn: currentMember.roleNameEn,
    }

    return prev
  }, {} as Record<string, IGroupChatMember>)
}

/**
 * 群成员返回数据处理
 * @param groupId 群 id
 * @param memberRes 后端返回群成员
 * @param mutedMemberIds 群成员禁言 id
 * @returns 返回群成员数据处理
 */
export const disposeGroupMemberRes = (
  groupId: EntityId,
  memberRes: QueryListByGroupIdResponse["items"],
  mutedMemberIds: EntityId[],
) => {
  // 处理群成员
  const { addMembers, delMembers } = filterMembersArrNoDel(memberRes)
  // 格式化成员
  const membersMap = formatGroupMember(groupId, addMembers)
  // 更新禁言数据
  mutedMemberIds.forEach((memberId) => {
    if (membersMap[memberId]) {
      membersMap[memberId].muted = true
    }
  })

  return { membersMap, delMembers }
}

export function suggestPageSize(
  memberCount: number,
  {
    targetRequests = 8, // 期望一个群大约用几次请求拉完：5/6/8/10 可按需调整
    minPageSize = 1000, // 约束：最小 1000
    maxPageSize = 10000, // 约束：最大 10000
    snapSteps = [
      // 常用档位（利于缓存/稳定）
      2000, 2500, 3000, 4000, 5000, 6000, 8000, 10000,
    ],
  } = {},
): number {
  if (memberCount <= 0) return minPageSize

  // 理想页大小 = 总人数 / 目标请求数
  const ideal = Math.ceil(memberCount / Math.max(1, targetRequests))

  // 裁剪到 min/max
  const clipped = Math.max(minPageSize, Math.min(maxPageSize, ideal))

  let snapped = snapSteps[0]
  for (const s of snapSteps) {
    if (Math.abs(s - clipped) < Math.abs(snapped - clipped)) snapped = s
  }

  return Math.max(minPageSize, Math.min(maxPageSize, snapped))
}
