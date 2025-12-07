import { useMemo } from "react"

import { type GroupMember } from "~/entities"
import { getMembersArrToObj, type EntityId } from "~/utils"

import { useGetAllGroupMembers } from "./groups"

// 群组成员详情
export type DetailedGroupMember = GroupMember

// 群组成员详情记录
export type DetailedGroupMemberRecord = Record<EntityId, DetailedGroupMember>

/**
 * 返回群组成员详情列表
 *
 * @param groupId 群组 ID
 * @returns 群组成员详情列表
 */
export const useDetailedGroupMemberRecord = (conversationId: EntityId): DetailedGroupMemberRecord => {
  // const { groupMap } = useContext(ConversationContext)
  // const groupMap = useGroupModel("groups")
  // const group = groupMap[groupId]

  // if (!groupMembers) return {}

  const groupMembers = useGetAllGroupMembers(conversationId)

  return useMemo(() => {
    if (!groupMembers) return {}

    const groupMembersMap = getMembersArrToObj(groupMembers)

    return groupMembersMap
  }, [conversationId, groupMembers])
}

// export const useGetGroupMembers = () => {
//   const groupMap = useGroupModel("groups")

//   return useCallback(
//     (groupId: EntityId) => {
//       return groupMap[groupId].members ?? {}
//     },
//     [groupMap],
//   )
// }
