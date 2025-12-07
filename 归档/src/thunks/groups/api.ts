import { groups } from "~/services"
import type { GroupMutedInfo } from "~/services/api"
import type { EntityId } from "~/utils"

/**
 * 更新群组禁言状态请求屏障
 */
const isMutedInGroupBarrier: Record<EntityId, Promise<GroupMutedInfo>> = {}

/**
 * 更新群组禁言状态的 thunk
 */
export const isMutedInGroup = async (groupId: EntityId) => {
  if (!isMutedInGroupBarrier[groupId]) {
    isMutedInGroupBarrier[groupId] = groups.isMutedInGroup(groupId)
  }

  const { groupMuted, remainingTime } = await isMutedInGroupBarrier[groupId]

  delete isMutedInGroupBarrier[groupId]

  return { id: groupId, groupMuted, remainingTime }
}

/**
 * 更新特定群组的 thunk
 */
export const fetchGroup = async (groupId: EntityId) => {
  const groupData = await groups.fetchGroup(groupId)

  if (!groupData || !groupData.group) return null

  const res = await isMutedInGroup(groupId)

  return {
    clientTime: groupData.clientTime,
    details: {
      ...groupData.group,
      ...res,
    },
  }
}
