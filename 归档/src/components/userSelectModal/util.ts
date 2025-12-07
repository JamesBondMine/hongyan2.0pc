import { t } from "i18next"

import { DEFAULT_FRIEND_ID, isDefaultFriend } from "~/constant"
import { IGroupChat, User, UserDisableStatus } from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import { session } from "~/session"
import { getRecentConversationList, getUserById } from "~/StateManager"
import {
  BaseUserParams,
  getAllUserAndOnlineCount,
  getQueryGroupChats,
  getRecursionAllUsers,
  getUsersList,
} from "~/utils"
import { orderUsersFun } from "~/utils/generateSortedPinyinMap"

export const defaultPageSize = 100

export const sortUserList = (users: User[] = []) => {
  const onlineChildren = users.filter((x: User) => x.onlineStatus)
  const offlineChildren = users.filter((x: User) => !x.onlineStatus)

  return orderUsersFun(onlineChildren).concat(orderUsersFun(offlineChildren))
}

// 递归调用获取数据库好友，避免一次性ipc传输数据大，造成页面卡死
export const getAllUsers = async (params?: BaseUserParams) => {
  return await getRecursionAllUsers({
    attributes: [
      "id",
      "username",
      "remarks",
      "remarksPinyin",
      "nickname",
      "nicknamePinyin",
      "ugUuid",
      "avatar",
      "onlineStatus",
      "roleId",
    ],
    where: {
      status: 1,
    },
    excludeNotIn: {
      id: [DEFAULT_FRIEND_ID.FILE_ASSISTANT, session.userId],
      disableStatus: [UserDisableStatus.ACCOUNT_CANCELLATIONS],
    },
    order: [
      ["onlineStatus", "DESC"],
      ["nicknameSort", "ASC"],
    ],
    ...params,
  })
}

// 递归调用获取数据库好友，避免一次性ipc传输数据大，造成页面卡死
export const getAllGroups = async (params?: BaseUserParams, pageNo = 1, list: IGroupChat[] = []) => {
  try {
    const pageSize = 3000
    const result = await getQueryGroupChats({
      pageNo,
      pageSize,
      attributes: ["id", "avatar", "name"],
      ...params,
    })
    const data = result?.data || []

    if (data.length > 0) {
      list = list.concat(data)

      if (data.length === pageSize) {
        list = await getAllGroups(params, pageNo + 1, list)
      }
    }
  } catch (error) {
    console.error(error)
  }

  return list
}

// 获取100条各分组好友数量，便于快速渲染页面
export const getLimitUsers = async (groups: any[] = []) => {
  // get group list children pageNO defaultPageSize
  return await Promise.all(
    groups.map(async (item) => {
      try {
        const res = await getUsersList({
          pageNo: 1,
          pageSize: defaultPageSize,
          attributes: [
            "id",
            "username",
            "remarks",
            "remarksPinyin",
            "nickname",
            "nicknamePinyin",
            "ugUuid",
            "avatar",
            "onlineStatus",
          ],
          where: {
            status: 1,
          },
          includeIn: {
            ugUuid: item.ugType === "-1" ? [null, item.ugUuid] : [item.ugUuid],
          },
          excludeNotIn: {
            id: [DEFAULT_FRIEND_ID.FILE_ASSISTANT, session.userId],
            disableStatus: [UserDisableStatus.ACCOUNT_CANCELLATIONS],
          },
          order: [
            ["onlineStatus", "DESC"],
            ["nicknameSort", "ASC"],
          ],
        })

        return sortUserList(res?.data || [])
      } catch (e) {
        return []
      }
    }),
  )
}

// 获取群成员与在线数量
export const getGroupByUserCount = async (groups: any[] = []) => {
  const resultGroupCount = await getAllUserAndOnlineCount(
    {
      id: [DEFAULT_FRIEND_ID.FILE_ASSISTANT, session.userId],
      disableStatus: [UserDisableStatus.ACCOUNT_CANCELLATIONS],
    },
    {
      status: 1,
    },
  )

  // 默认分组，user表ugUuid为null，但sdk推送修改分组会将user表ugUuid更改为groupings id，导致数据统计不准，所以需要进行数据合并
  const groupCount: any[] = resultGroupCount || []
  const defaultGroupId = groups.find((item) => item.ugType === "-1")?.id || ""
  const defaultGroupIndex = groupCount.findIndex((item: { ugUuid: string }) => item.ugUuid === defaultGroupId)

  if (defaultGroupIndex > -1) {
    const groupCountItem = groupCount[defaultGroupIndex]
    const index = groupCount.findIndex((item: { ugUuid: null }) => !item.ugUuid)

    if (groupCount[index]) {
      const { totalCount, onlineCount } = groupCountItem

      groupCount[index].totalCount = groupCount[index].totalCount + totalCount
      groupCount[index].onlineCoun = groupCount[index].onlineCount + onlineCount
    }

    groupCount.splice(defaultGroupIndex, 1)
  }

  return groupCount
}

// 获取最近会话/联系人
export const getFriendConversationList = async (isOnlyFriend: boolean) => {
  let conversions: any[] = await getRecentConversationList(
    isOnlyFriend ? [CONVERSATION_TYPE.FRIEND] : [CONVERSATION_TYPE.FRIEND, CONVERSATION_TYPE.GROUP],
  )
  conversions =
    conversions
      ?.filter((item) => {
        if (item.type === "FRIEND") {
          const user = getUserById(item.targetId)

          if (user?.disableStatus === UserDisableStatus.ACCOUNT_CANCELLATIONS) {
            return false
          }
        }

        return !["administrator", session.userId].includes(item.targetId as string) && !isDefaultFriend(item.targetId)
      })
      .map<User>((item) => {
        let roleId: number | undefined

        if (item.type === "FRIEND") {
          const user = getUserById(item.targetId)
          roleId = user?.roleId
        }

        return {
          ...item,
          id: item.targetId,
          username: item.name,
          nickname: item.name,
          avatar: item.avatar,
          roleId,
        }
      }) || []

  return {
    id: "recent_friend",
    text: isOnlyFriend ? t("最近联系人") : t("最近会话"),
    children: conversions,
    length: conversions.length,
    ugOrder: 0,
    ugType: "recent_ugType",
  }
}

export const formatGroup = (groups: IGroupChat[] = [], length?: number) => {
  const children =
    groups?.map((item) => ({
      id: item.id,
      nickname: item.name,
      username: item.name,
      conversationType: CONVERSATION_TYPE.GROUP,
      avatar: item.avatar,
      type: "GROUP",
    })) || []

  return {
    id: "recent_group",
    text: t("群聊"),
    children,
    length: length || children.length,
    ugOrder: 0,
    ugType: "recent_ugType",
  }
}
