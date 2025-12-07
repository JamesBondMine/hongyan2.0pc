import { IGroupChat } from "~/entities"
import { PaginationType } from "~/services/api"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import {
  getAllGroupChats,
  getGroupChatLatestUpdateTime,
  getGroupStatus,
  getRoleName,
  setGroupChatLatestSyncTime,
  updateManyGroupChats,
} from "~/utils"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"

import { deleteGroup, setGroups } from "../groups"
import { groupModule } from "../groups/groupModule"

let getGroupListLoading = false

/**
 * 从 API 群组列表
 */
export async function loadGroupList({ pageNumber = 1, pageSize = 500 }) {
  try {
    if (getGroupListLoading) {
      return
    }

    const groupChatLatestUpdateTime = await getGroupChatLatestUpdateTime()
    let groupChatUpdateTime: number | undefined

    if (groupChatLatestUpdateTime) {
      groupChatUpdateTime = Number(groupChatLatestUpdateTime)
    }

    getGroupListLoading = true
    const clientTime = await getGroupList({
      pageNumber,
      pageSize,
      syncTime: groupChatUpdateTime,
    })

    if (clientTime) {
      // 数据更新完毕，设置增量时间
      await setGroupChatLatestSyncTime(clientTime)
      const resGroups = await getAllGroupChats()

      if (resGroups) {
        groupModule.dispatch(setGroups(resGroups))
      }
    }
  } catch (e) {
    console.error("加载群组列表异常", e)
  } finally {
    getGroupListLoading = false
  }
}

// 获取全部用群列表信息，若无时间则全量，有时间则增量获取
async function getGroupList(params: PaginationType): Promise<string> {
  try {
    const { pageNumber = 1, pageSize = 500, syncTime } = params
    const { data, clientTime } = await bizClient.group.list(pageNumber, pageSize, syncTime)

    if (!data.rows || !data.rows.length) return clientTime

    const groups: IGroupChat[] = []
    data.rows.forEach((item) => {
      const {
        groupId: id,
        groupName: name,
        groupAvatar: avatar,
        msgTop,
        msgNoPromt,
        groupStatus,
        userGroupRole,
        isGroupChat,
        leaveGroupStatus,
        isPrivateChat,
        isNeedVerify,
        memberCount,
        groupInformStatus,
        isShowQrCode,
        closeSearchUser,
        isActiveEnabled,
      } = item as any

      const group = {
        id,
        name,
        avatar,
        status: getGroupStatus(groupStatus),
        currentUserRole: getRoleName(userGroupRole),
        doNotDisturbed: msgNoPromt === 1,
        stickToToped: msgTop === 1,
        groupMuted: isGroupChat === 1,
        userInGroup: leaveGroupStatus === 0,
        isPrivateChat,
        isNeedVerify,
        memberCount,
        groupInformStatus,
        isShowQrCode,
        closeSearchUser,
        isActiveEnabled,
      }

      if (leaveGroupStatus === 1) {
        groupModule.dispatch(deleteGroup(id))
        delayLogReport(
          "删除本地群组,增量更新群组列表，需要删除本地群组数据",
          { content: `deletedGroups: ${id}`, userId: session.userId },
          LOG_TYPE.CUSTOM,
        )
      } else {
        groups.push(group)
      }
    })

    if (groups.length) {
      // 更新数据库
      await updateManyGroupChats(groups, [
        "name",
        "avatar",
        "status",
        "memberCount",
        "currentUserRole",
        "doNotDisturbed",
        "stickToToped",
        "groupMuted",
        "userInGroup",
        "isPrivateChat",
        "isNeedVerify",
        "groupInformStatus",
      ])
    }

    if (pageNumber === 1 && groups.length) {
      groupModule.dispatch(setGroups(groups))
    }

    if (data.rows.length < 500) {
      return clientTime
    }

    return getGroupList({ ...params, pageNumber: pageNumber + 1 })
  } catch (e) {
    console.log("获取群信息异常", e)

    return ""
  }
}
