import type {
  AddGroupingsFunction,
  DeleteGroupingsFunction,
  FetchGroupingsFunction,
  UpdateGroupingsFunction,
  UpdateUserGroupingsFunction,
} from "~/services/api"
import { loadGroupings } from "~/StateManager"
import { useFriendGroupStore } from "~/stores/friendGroups"
import { upsertOneSyncTime } from "~/utils"

import { userClient } from "./clients"

/**
 * 抓取分组列表
 *
 * @returns 抓取到的分组列表
 */
export const fetchGroupings: FetchGroupingsFunction = async () => {
  const { data, clientTime } = await userClient.grouping.groupingReqList()

  if (clientTime) {
    // const date = format(new Date(Number(clientTime)), "yyyy-MM-dd HH:mm:ss")
    // console.log("=>(groupings.ts:35) date", date)

    upsertOneSyncTime("friendGroup", clientTime)
  }

  return data
}

/**
 * 新建分组
 *
 * @param groupingName 分组昵称
 */
export const addGrouping: AddGroupingsFunction = async (groupingName: string) => {
  const result = await userClient.grouping.addGrouping(groupingName)
  loadGroupings().then(() => {
    useFriendGroupStore.getState().initFriendGroups()
  })

  return result
}
/**
 * 更新分组
 *
 * @param userUid 用户 ID
 *  @param ugName 分组昵称
 *  @param ugUuid 分组ID
 *
 */
export const updateGrouping: UpdateGroupingsFunction = async (groupingObj: {
  ugType: string
  ugName: string
  ugUuid: string
}) => {
  const result = await userClient.grouping.updateGrouping(groupingObj)
  useFriendGroupStore.getState().updateFriendGroupName({ id: result.ugUuid, name: result.ugName })
}
/**
 * 删除分组
 *
 * @param userUid 用户 ID
 *  @param ugName 分组昵称
 *  @param ugUuid 分组ID
 *
 *
 */
export const deleteGroupings: DeleteGroupingsFunction = async ({ ugUuid }) => {
  await userClient.grouping.deleteGroupings({ ugUuid })
  useFriendGroupStore.getState().deleteFriendGroup(ugUuid)
}

/**
 * 更改用户分组
 *
 * @param userUid 用户 ID
 *  @param ugName 分组昵称
 *  @param ugUuid 分组ID
 *
 *
 */
export const updateUserGrouping: UpdateUserGroupingsFunction = async (groupingObj) => {
  await userClient.grouping.updateUserGrouping(groupingObj)
}
