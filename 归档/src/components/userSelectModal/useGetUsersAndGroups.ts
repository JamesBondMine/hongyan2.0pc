import { useState, useEffect } from "react"

import { User } from "~/entities"
import { loadGroupings } from "~/StateManager"
import { useFriendGroupList } from "~/stores/friendGroups"
import { getQueryGroupChats } from "~/utils"

import {
  getLimitUsers,
  getAllUsers,
  getGroupByUserCount,
  getFriendConversationList,
  formatGroup,
  getAllGroups,
  sortUserList,
} from "./util"

interface GroupingItem {
  id: string
  text: string
  ugOrder: string | number
  ugType: string
  children?: User[]
  length?: number
}

interface UseGetUsersAndGroups {
  type: "selectMember" | "deleteMember" | "selectMemberAndGroup"
}

export const useGetUsersAndGroups = ({ type }: UseGetUsersAndGroups) => {
  const groupingsList = useFriendGroupList()

  const [allUserLoading, setAllUserLoading] = useState(false)
  const [loading, setLoading] = useState(false)
  const [members, setMembers] = useState<User[]>([])
  const [groupings, setGroupings] = useState<GroupingItem[]>([])

  const defaultPageSize = 100

  useEffect(() => {
    if (type === "selectMember" || type === "selectMemberAndGroup") {
      getUserAndGroups()
    }
  }, [])

  const getGroupingsList = async (): Promise<GroupingItem[]> => {
    let groups = []

    if (groupingsList.length > 0) {
      groups = groupingsList
    } else {
      await loadGroupings()

      return []
    }

    groups = groups.map((item) => ({
      id: item.id as string,
      text: item.ugName,
      ugOrder: item.ugOrder,
      ugType: item.ugType,
      children: [],
      length: 0,
    }))

    setGroupings(groups)

    return groups
  }

  const getUserAndGroups = async () => {
    setLoading(true)
    // 获取群分组
    const groups = await getGroupingsList()
    // 获取少量好友分组，便于快速渲染页面
    const groupsChildren = await getLimitUsers(groups)
    // 获取各群数量
    const resultCount = await getGroupByUserCount(groups)
    // 获取最近会话
    const recentConversation = await getFriendConversationList(type === "selectMember")

    const baseGroupings: any[] = [recentConversation]

    // 群聊数据
    if (type === "selectMemberAndGroup") {
      const groups = await getQueryGroupChats({
        pageNo: 1,
        pageSize: defaultPageSize,
        attributes: ["id", "avatar", "name"],
      })
      baseGroupings.push(formatGroup(groups?.data || [], groups?.total))
    }

    setGroupings(
      baseGroupings.concat(
        groups.map((item, index) => {
          const { totalCount } =
            resultCount.find((user) => (item.ugType === "-1" ? !user.ugUuid : user.ugUuid === item.id)) || {}

          return {
            ...item,
            children: groupsChildren[index] || [],
            length: totalCount || 0,
          }
        }),
      ),
    )

    // 异步获取全部好友与群组，避免首次数据量大，一次性加载耗时长，体验不好
    getAllUserAndGroups()
    setLoading(false)
  }

  // async get all users and groups
  const getAllUserAndGroups = async () => {
    setAllUserLoading(true)
    try {
      let groupsItem: any
      const res = await getAllUsers()

      if (type === "selectMemberAndGroup") {
        groupsItem = await getAllGroups()
        groupsItem = formatGroup(groupsItem)
      }

      // 分页全量加载，避免ipc一次性传输数据量大导致页面长时间卡顿
      const currentMembers = sortUserList(res || [])

      // 如果包含群聊，则将群聊放入
      setMembers(type === "selectMemberAndGroup" ? (groupsItem?.children || []).concat(currentMembers) : currentMembers)
      setGroupings((group) =>
        group.map((item) => {
          if (item.ugType === "recent_ugType") {
            if (item.id === "recent_group") {
              return groupsItem
            }

            return item
          }

          return {
            ...item,
            children: currentMembers.filter((i) => (item.ugType === "-1" ? !i.ugUuid : i.ugUuid === item.id)),
          }
        }),
      )
    } catch (e) {
      console.log(e)
    }
    setAllUserLoading(false)
  }

  return {
    loading,
    members,
    groupings,
    allUserLoading,
    getAllUserAndGroups,
    setMembers,
  }
}
