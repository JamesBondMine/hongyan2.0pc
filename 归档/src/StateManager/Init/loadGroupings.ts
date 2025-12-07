import type { Groupings } from "~/entities"
import { fetchGroupings } from "~/services/java/groupings"
import { updateManyFriendGroups, deleteManyFriendGroups } from "~/utils/friendGroups"
import { updateManyUserFields } from "~/utils/users"

/**
 * 加载分组。
 *
 */

export const loadGroupings = async () => {
  try {
    try {
      const groupingsList = await fetchGroupings()
      const { groupList, delGroupList } = groupingsList.reduce<{ groupList: Groupings[]; delGroupList: Groupings[] }>(
        (acc, group) => {
          // 确保每个分组都有 id 字段，并过滤掉数据库不需要的字段
          const groupWithId: Groupings = {
            id: group.ugUuid,
            ugUuid: group.ugUuid,
            ugName: group.ugName,
            ugType: group.ugType,
            ugOrder: group.ugOrder,
            ugUpdateDateTime: group.ugUpdateDateTime,
          }

          if (group?.delFlag === 0) {
            acc.groupList.push(groupWithId)
          } else {
            acc.delGroupList.push(groupWithId)
          }

          return acc
        },
        {
          groupList: [],
          delGroupList: [],
        },
      )
      console.log("远端 查询 好友分组列表 结果", { groupList, delGroupList })

      if (groupList.length) {
        // 将分组列表写入或更新到本地数据库
        await updateManyFriendGroups(groupList)
        console.log(`成功写入 ${groupList.length} 个分组到本地数据库`)
      }

      if (delGroupList.length) {
        // 从本地数据库删除已标记删除的分组
        const delGroupIds = delGroupList.map((group) => group.ugUuid)

        // 将这些分组下的所有用户的 ugUuid 设置为 null
        await Promise.all(delGroupIds.map((groupId) => updateManyUserFields({ ugUuid: null }, { ugUuid: groupId })))
        console.log(`已将 ${delGroupList.length} 个分组下的用户 ugUuid 设置为 null`)

        await deleteManyFriendGroups(delGroupIds)
        console.log(`成功删除 ${delGroupList.length} 个分组从本地数据库`)
      }
    } catch (e) {
      console.error("获取分组列表异常", e)
    }
  } catch (e) {
    console.error("加载分组列表异常", e)
  }
}
