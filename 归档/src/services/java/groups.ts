import Storage from "store"

import {
  GROUP_INVITATION_ENUM,
  GROUP_PRIVATE_ENUM,
  GROUP_SWITCH_ENUM,
  MEMBER_ACTIVE_INTERVAL,
  OssStorage,
} from "~/constant"
import {
  BaseUser,
  buildConversationId,
  Group,
  IGroupChat,
  IGroupChatMember,
  IUser,
  parseConversationId,
} from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import type {
  CreateGroupFunction,
  CreateGroupNoticeFunction,
  DeleteGroupNoticeFunction,
  FetchGroupsFunction,
  FindGroupAllForbid,
  GroupAdminMember,
  GroupForbidSendMsgFunction,
  InviteGroupMembersFunction,
  IsMutedInGroupFunction,
  paramMembers,
  TransferGroupOwnerFunction,
  UpdateGroupAvatarFunction,
  UpdateGroupNameFunction,
  UpdateGroupNicknameFunction,
  UpdateGroupNoticeFunction,
} from "~/services/api"
import { QueryListByGroupIdResponse } from "~/services/java/biz-sdk/GroupMemberService"
import { session } from "~/session"
import {
  getCurrentConversationId,
  groupModule,
  setGroupRobot,
  setMembers,
  updateConversationDB,
  updateGroup,
} from "~/StateManager"
import { getLastMessageByConversationIdDB } from "~/StateManager/Init/loadMessage"
import {
  clearConversationMessagesBeforeTime,
  countGroupChatMembersByGroupId,
  deleteGroupChatMember,
  deleteManyGroupChatMembersByGroupId,
  disposeGroupMemberRes,
  EntityId,
  formatGroupMember,
  getAllGroupChatMembers,
  getGroupChatMemberLatestUpdateTime,
  getGroupStatus,
  getMemberActivityScoreLatestUpdateTime,
  getMembersArrToObj,
  getOneGroupChatById,
  getOneUserById,
  getRoleName,
  setGroupChatMemberLatestSyncTime,
  setMemberActivityScoreSyncTime,
  TaskFuntion,
  taskQueueLimit,
  updateGroupChatMembers,
  updateManyGroupChatMembers,
  uploadMediaFile,
  suggestPageSize,
} from "~/utils"
import { arrayUnRepeatEnsureSort } from "~/utils/common"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"

import { ResponseClientTime } from "./base"
import {
  GetGroupInfoResponse,
  GroupActivityLevelRulesResponse,
  GroupNoticeDetailParams,
  GroupNoticeListParams,
} from "./biz-sdk/GroupService"
import { RobotList } from "./biz-sdk/SystemService"
import { bizClient } from "./clients"
import { fetchUser } from "./users"

/**
 * 最长有效的禁言时间，超过即判断为永久禁言
 */
const MAX_DURATION_MS = 30 /* 天 */ * 24 * 60 * 60 * 1000

/**
 * 抓取群组 列表
 *
 * @returns 抓取到的群组 列表
 */
export const fetchGroups: FetchGroupsFunction = async ({ pageNumber = 1, pageSize = 100, syncTime }) => {
  let groupsAll: any[] = []
  const groups: IGroupChat[] = []
  const deletedGroups: IGroupChat[] = []

  let tempPageNumber = pageNumber
  let clientReturnTime = ""

  const fetchData = async (pageNumber = 1, pageSize = 100) => {
    const res = await bizClient.group.list(pageNumber, pageSize, syncTime)
    const { clientTime } = res
    const { rows, pages } = res.data

    clientReturnTime = clientTime
    groupsAll = groupsAll.concat(rows)

    if (tempPageNumber < pages) {
      await fetchData(++tempPageNumber)
    }
  }

  await fetchData(tempPageNumber, pageSize)

  // 处理重复数据，导致数据处理异常
  arrayUnRepeatEnsureSort(groupsAll, "groupId").forEach((item) => {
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
      deletedGroups.push(group)
    } else {
      groups.push(group)
    }
  })

  return {
    groups,
    deletedGroups,
    clientTime: clientReturnTime,
  }
}

/**
 * 抓取群组
 *
 * @param paramGroupId 群组 ID 参数
 * @returns 抓取到的群组
 */
export const fetchGroup = async (paramGroupId: EntityId) => {
  let groupInfo: GetGroupInfoResponse
  let clientReturnTime: string

  // 群信息加载
  try {
    const { data: groupInfoData, clientTime } = await bizClient.group.getGroupInfo(session.userId, String(paramGroupId))
    clientReturnTime = clientTime
    groupInfo = groupInfoData

    // 可能出现群不存在的情况
    if (!groupInfo || !groupInfo.groupId) {
      // 上报群信息获取错误日志
      delayLogReport(
        "【群成员加载中】",
        `请求接口：getGroupInfo，用户ID：${session.userId}，群ID：${paramGroupId}，接口返回群ID为空`,
        LOG_TYPE.SHORT_CONNECT,
      )

      return
    }

    // 如果存在聊天记录清空记录，则清空本地对应的数据
    if (groupInfo.canMsgTime) {
      const conversationId = buildConversationId(CONVERSATION_TYPE.GROUP, paramGroupId)
      clearConversationMessagesBeforeTime({
        conversationId,
        timestamp: groupInfo.canMsgTime,
      })
      const conversationLastMessage = await getLastMessageByConversationIdDB(conversationId)

      // 判断是否清空会话最后一条消息
      if (conversationLastMessage && conversationLastMessage.timestamp <= groupInfo.canMsgTime) {
        updateConversationDB(conversationId, { latestMessageId: undefined })
      }
    }
  } catch (error) {
    // 重置群成员设置加载状态
    groupModule.dispatch(updateGroup(paramGroupId, { loadingGroupMember: false }))
    // 上报群信息获取错误日志
    delayLogReport(
      "【群成员加载中】",
      `请求接口：getGroupInfo，用户ID：${session.userId}，群ID：${paramGroupId}，错误信息：${JSON.stringify(error)}`,
      LOG_TYPE.SHORT_CONNECT,
    )

    return
  }

  const {
    groupId: id,
    groupAvatar: rawAvatar,
    groupName: name,
    groupStatus,
    msgNoPromt,
    msgTop,
    userInGroup,
    isPrivateChat,
    isNeedVerify,
    isGroupChat,
    isShowHistory,
    isMessageInform,
    isNetCall,
    userGroupRole,
    nicknameInGroup,
    memberCount,
    groupMemberList,
    groupNotice: { content, translateContent, noticeUpdateUserUid: fromUserId, noticeId, topStatus },
    groupInformStatus,
    isShowQrCode,
    closeSearchUser,
    isActiveEnabled,
  } = groupInfo

  // 移除协议、主机名、端口和文件下载端点路径前缀
  const avatar = rawAvatar?.replace(/^.*?uri=/, "")

  // 当前用户群成员信息
  let currentUser: IUser
  try {
    // 创建当前用户在群中的成员, 因为有些时候，当前用户不在前20个人中
    // const currentUser = getUserById(session.userId)
    const userRes = await getOneUserById(session.userId)

    if (!userRes) {
      currentUser = await fetchUser(session.userId)
    } else {
      currentUser = userRes
    }
  } catch (error) {
    // 上报群信息获取错误日志
    delayLogReport(
      "【群成员加载中】",
      `用户ID：${session.userId}，群ID：${paramGroupId}，获取当前用户再群中信息时出错，错误信息：${JSON.stringify(
        error,
      )}`,
      LOG_TYPE.SHORT_CONNECT,
    )

    return
  }

  const userMember: QueryListByGroupIdResponse["items"][0] = {
    areMyFriend: false,
    joinTime: "",
    userName: currentUser.username,
    userUid: String(currentUser.id),
    userAvatar: currentUser.avatar,
    userNickname: currentUser.nickname,
    roleId: currentUser.roleId,
    roleName: currentUser.roleName,
    roleNameEn: currentUser.roleNameEn,
    nicknameInGroup,
    role: userGroupRole,
    latestUpdateTime: Date.now(),
  }

  // 部分群成员
  const groupMembers = formatGroupMember(id, groupMemberList.concat(userMember) as QueryListByGroupIdResponse["items"])

  if (!Object.keys(groupMembers).length) {
    // 重置群成员设置加载状态
    groupModule.dispatch(updateGroup(paramGroupId, { loadingGroupMember: false }))
    // 上报群信息获取错误日志
    delayLogReport(
      "【群成员加载中】",
      `请求接口：getGroupInfo，用户ID：${session.userId}，群ID：${paramGroupId}，未获取到群成员信息`,
      LOG_TYPE.SHORT_CONNECT,
    )

    return
  }

  // 当前用户身份
  const currentUserRole = getRoleName(userGroupRole)

  // 禁言列表 当群解散，被移出群聊时，不需要获取禁言列表
  let mutedMemberIds: EntityId[] = []
  try {
    if (currentUserRole !== "MEMBER" && userInGroup !== 0 && groupStatus !== 2) {
      const groupForbidRes = await bizClient.group.findAllForbid(String(paramGroupId))
      mutedMemberIds = groupForbidRes.map(({ forbidUserUid }) => forbidUserUid)
    } else {
      mutedMemberIds = []
    }
  } catch (error) {
    // 上报群信息获取错误日志
    delayLogReport(
      "【群成员加载中】",
      `用户ID：${session.userId}，群ID：${paramGroupId}，禁言列表时，错误信息：${JSON.stringify(error)}`,
      LOG_TYPE.SHORT_CONNECT,
    )
    mutedMemberIds = []
  }

  // 更新群成员禁言状态
  mutedMemberIds.forEach((memberId) => {
    if (groupMembers[memberId]) {
      groupMembers[memberId].muted = true
    }
  })

  const group: Group = {
    id,
    avatar,
    name,
    members: groupMembers, // groupMembers,
    memberCount,
    announcement: {},
    status: getGroupStatus(groupStatus),
    doNotDisturbed: msgNoPromt === 1,
    stickToToped: msgTop === 1,
    userInGroup: userInGroup === 1,
    groupMuted: isGroupChat === 1,
    isPrivateChat,
    isNeedVerify,
    removedFromGroup: userInGroup === 0,
    disbandedFromGroup: groupStatus === 2,
    isShowHistory,
    isMessageInform,
    isNetCall: isNetCall === 1,
    currentUserRole, // ...genCache(),
    loadingGroupMember: false,
    groupInformStatus,
    isShowQrCode,
    closeSearchUser,
    isActiveEnabled,
  }

  // 群公告存在时添加群公告
  if (content !== undefined && fromUserId !== undefined) {
    // 获取原群公告
    const groupInfo = await getOneGroupChatById(id)

    group.announcement = {
      content,
      translateContent: translateContent || "",
      publisherUserId: fromUserId,
      isShow: topStatus === 1,
      isRead: groupInfo?.announcement?.isRead || false,
      id: noticeId,
    }
  }

  // 群机器人存在时添加机器人
  let robotRes: RobotList[]

  try {
    robotRes = await bizClient.system.getRobotList(id)
  } catch (error) {
    robotRes = []
  }

  if (robotRes) {
    const robotResObj = robotRes.reduce((robotsObj, robotItem) => {
      robotsObj[robotItem.userUid] = {
        id: robotItem.id,
        username: robotItem.robotName,
        nickname: robotItem.robotName,
        avatar: robotItem.headPhoto,
        remarks: robotItem.robotDesc,
      }

      return robotsObj
    }, {} as Record<string, BaseUser>)

    // 第二个参数代表是否要与之前的机器人数据进行合并
    groupModule.dispatch(setGroupRobot(robotResObj, true))
  }

  // 群成员更新时间
  const lastUpdateGroupMember = await getGroupChatMemberLatestUpdateTime(id)
  let lastUpdateGroupMemberTime = lastUpdateGroupMember ? Number(lastUpdateGroupMember) : undefined

  if (lastUpdateGroupMemberTime) {
    // 判断本地是否有数据
    const countNum = await countGroupChatMembersByGroupId(id)

    // 没有数据，重新加载数据
    if (!countNum) {
      lastUpdateGroupMemberTime = undefined
    }
  }

  if (!lastUpdateGroupMemberTime) {
    group.loadingGroupMember = true
    // 全量更新
    fetchGroupAllMembers(paramGroupId, mutedMemberIds)
  } else {
    // 增量更新
    await syncGroupAllMembers(paramGroupId, mutedMemberIds, lastUpdateGroupMemberTime)
    // 更新活跃度分数信息
    syncGroupMembersActivityScore(String(paramGroupId))
  }

  return { clientTime: clientReturnTime, group }
}

// 全量拉取群成员
export async function fetchGroupAllMembers(groupId: EntityId, mutedMemberIds: EntityId[]) {
  let memberCount = 0
  // 预请求获取数量
  try {
    const queryRes = await bizClient.groupMember.queryListByGroupId({ groupId, pageNumber: 1, pageSize: 1 })

    if (queryRes) {
      memberCount = queryRes.data.totalCount
    }
  } catch (error) {
    // 上报群信息获取错误日志
    delayLogReport(
      "【群成员加载中】",
      `用户ID：${session.userId}，群ID：${groupId}，错误信息：${JSON.stringify(error)}`,
      LOG_TYPE.SHORT_CONNECT,
    )
  }

  if (!memberCount) {
    const groupMembersRes = await getAllGroupChatMembers(groupId)

    if (groupMembersRes) {
      // 重新更新状态数据
      const allMembers = getMembersArrToObj(groupMembersRes)
      groupModule.dispatch(setMembers(groupId, allMembers, true))
    }

    // 重置群成员加载状态
    groupModule.dispatch(updateGroup(groupId, { loadingGroupMember: false }))

    return
  }

  // 全量更新前，清空本地数据
  await deleteManyGroupChatMembersByGroupId(groupId)

  // 记录增量时间
  let localSyncTime: string
  // 每页加载数据量
  const pageSize = suggestPageSize(memberCount, {
    targetRequests: 8,
    minPageSize: 1000,
    maxPageSize: 10000,
  })
  // 需要加载页码数量
  const pageNumber = Math.ceil(memberCount / pageSize)
  // 并发任务列表
  const partTaskList: TaskFuntion<ResponseClientTime<QueryListByGroupIdResponse> | undefined>[] = []
  // 创建并发任务队列
  for (let i = 1; i <= pageNumber; i++) {
    partTaskList.push(() => bizClient.groupMember.queryListByGroupId({ groupId, pageNumber: i, pageSize }))
  }
  // 执行并发任务
  const abort = taskQueueLimit<ResponseClientTime<QueryListByGroupIdResponse> | undefined>({
    requestList: partTaskList,
    // 每个任务成功执行回调
    successFn: (memberRes) => {
      if (memberRes) {
        const {
          data: { items: memberList },
          clientTime,
        } = memberRes

        // 第一页第一条数据的时间，作为增量时间进行保存
        localSyncTime = clientTime

        // 更新插入数据
        if (memberList && memberList.length) {
          // 解密用户名信息
          // const formateMemberList = memberList.map((item) => ({
          //   ...item,
          //   userName: decryptByAES(item.userName, DECRYPT_USER_NAME_KEY),
          // }))
          // 处理群成员数据
          const { membersMap } = disposeGroupMemberRes(groupId, memberList, mutedMemberIds)
          // 更新本地数据
          updateGroupChatMembers(groupId, Object.values(membersMap))
          // 更新状态数据
          groupModule.dispatch(setMembers(groupId, membersMap))
        }
      }

      // 获取当前会话，非当前会话打断并发任务
      const cID = getCurrentConversationId()

      if (cID) {
        const [_, targetId] = parseConversationId(cID)

        if (targetId !== groupId) {
          abort()
          // 重置群成员设置加载状态
          groupModule.dispatch(updateGroup(groupId, { loadingGroupMember: false }))
        }
      } else {
        abort()
        // 重置群成员设置加载状态
        groupModule.dispatch(updateGroup(groupId, { loadingGroupMember: false }))
      }
    },
    errorFn: (error) => {
      // 上报群信息获取错误日志
      delayLogReport(
        "【群成员加载中】",
        `用户ID：${session.userId}，群ID：${groupId}，错误信息：${JSON.stringify(error)}`,
        LOG_TYPE.SHORT_CONNECT,
      )
    },
    // 并发执行完毕回调（全部成功，或者重试5次结束）
    callback: async () => {
      const groupMembersRes = await getAllGroupChatMembers(groupId)

      // 本地数据一致,更新完毕
      if (groupMembersRes && groupMembersRes.length === memberCount) {
        // 全部加载完毕，记录时间，否则不进行时间记录
        setGroupChatMemberLatestSyncTime(groupId, String(localSyncTime))
        // 重新更新状态数据
        const allMembers = getMembersArrToObj(groupMembersRes)
        groupModule.dispatch(setMembers(groupId, allMembers, true))
        // 更新活跃度分数信息
        syncGroupMembersActivityScore(String(groupId))
      }

      // 重置群成员加载状态
      groupModule.dispatch(updateGroup(groupId, { loadingGroupMember: false }))
    },
    limits: 5,
  })
}

// 增量拉取群成员
export async function syncGroupAllMembers(
  groupId: EntityId,
  mutedMemberIds: EntityId[],
  lastUpdateGroupMemberTime: number,
) {
  try {
    // 拉取增量时间，留给服务器一些时间，确保数据正确
    const getSyncTime = lastUpdateGroupMemberTime - 10 * 1000
    // 请求增量数据
    const {
      data: { items: memberList },
      clientTime,
    } = await bizClient.groupMember.syncGroupMembers(groupId, getSyncTime)

    if (memberList && memberList.length > 0) {
      // 保存增量时间
      const localSyncTime = clientTime
      // 解密用户名信息
      // const formateMemberList = memberList.map((item) => ({
      //   ...item,
      //   userName: decryptByAES(item.userName, DECRYPT_USER_NAME_KEY),
      // }))
      // 处理群成员数据
      const { membersMap, delMembers } = disposeGroupMemberRes(groupId, memberList, mutedMemberIds)
      const delMemberIds = delMembers.map((member) => member.userUid)
      // 删除群成员
      await deleteGroupChatMember(groupId, delMemberIds)
      // 更新本地数据
      await updateGroupChatMembers(groupId, Object.values(membersMap))
      // 数据更新完毕，记录增量时间
      await setGroupChatMemberLatestSyncTime(groupId, String(localSyncTime))
    }

    // 增量需要获取本地数据后更新状态数据
    const groupMembersRes = await getAllGroupChatMembers(groupId)

    if (groupMembersRes) {
      const allMembers = getMembersArrToObj(groupMembersRes)

      groupModule.dispatch(setMembers(groupId, allMembers, true))
    }
  } catch (error) {
    console.log(error)
  }
}

/**
 * 判断用户是否在群组中被禁言。
 *
 * @param {string} paramGroupId - 群组ID。
 * @param {string} [userId] - 用户ID（可选），默认为当前会话用户的ID。
 *
 * @returns {Promise<{ groupMuted: boolean, remainingTime: number }>} 包含用户禁言状态和剩余禁言时间的Promise。
 */
export const isMutedInGroup: IsMutedInGroupFunction = async (paramGroupId, userId?) => {
  const { isGroupChat, endTime } = await bizClient.group.groupForbid(
    String(paramGroupId),
    userId ? String(userId) : session.userId,
  )

  console.log("isGroupChat, endTime", { isGroupChat, endTime })
  const groupMuted = isGroupChat === 1

  const endTimeInMilliseconds = endTime ? new Date(endTime).getTime() : 0

  const remainingTime = endTimeInMilliseconds - new Date().getTime() > MAX_DURATION_MS ? -1 : endTimeInMilliseconds

  return { groupMuted, remainingTime }
}

/**
 * 获取群内所有禁言成员列表
 * @param groupId 群组 ID
 * @returns 群内所有禁言成员列表
 */
export const findAllForbid: FindGroupAllForbid = async (groupId: EntityId) => {
  return bizClient.group.findAllForbid(String(groupId))
}

/**
 * 创建群组
 *
 * @param paramMemberIds 群组成员 ID 列表
 * @returns 群组 ID
 */

export const createGroup: CreateGroupFunction = async (paramMembers: paramMembers[]) => {
  const { groupId } = await bizClient.group.createGroup(
    paramMembers.map((item) => ({ nickName: item.nickname, userUid: String(item.id) })),
    String(session.userId),
    String(session.userId),
  )

  return groupId
}

/**
 * 邀请群组成员
 *
 * @param paramGroupId 群组 ID
 * @param paramMemberIds 群组成员 ID 列表
 * @returns 是否成功
 */
export const inviteGroupMembers: InviteGroupMembersFunction = async (paramGroupId, paramMemberIds, inviteDesc) => {
  return bizClient.group.groupMemberInviteJoin(
    String(paramGroupId),
    paramMemberIds.map((parmMemberId) => ({ userUid: String(parmMemberId) })),
    String(session.userId),
    inviteDesc,
  )
}

/**
 * 移除群组成员
 *
 * @param paramGroupId 群组 ID
 * @param paramMemberIds 群组成员 ID 列表
 * @returns 是否成功
 */
export const removeGroupMembers = async (paramGroupId: EntityId, paramMemberIds: EntityId[], delMemberMsg: boolean) => {
  return bizClient.group.kickGroupMember(String(paramGroupId), paramMemberIds, String(session.userId), delMemberMsg)
}

/**
 * 创建群公告
 *
 * @param paramGroupId 群组ID
 * @param paramNoticeContent 群公告内容
 * @param paramTranslateContent 群公告译文内容
 * @param paramStatus 是否置顶 （1：置顶，0：取消置顶）
 * @returns 是否更新群公告成功
 */
export const createGroupNotice: CreateGroupNoticeFunction = async (
  paramGroupId,
  paramNoticeContent,
  paramTranslateContent,
  paramStatus,
) => {
  return bizClient.group.createGroupNotice(String(paramGroupId), paramNoticeContent, paramTranslateContent, paramStatus)
}

// 查询群公告
export const getGroupNotice = async (params: GroupNoticeListParams) => {
  try {
    return await bizClient.group.queryGroupNoticeList(params)
  } catch (e) {
    console.error("查询群公告列表异常", params, e)

    return {
      rows: [],
      total: 0,
      pages: params.pageSize,
      current: params.pageNumber,
    }
  }
}

// 查询群公告列表,将第一条,放入群详情上面
export async function updateGroupNoticeGroupInfo(groupId: EntityId) {
  const groupNoticeList = await getGroupNotice({ groupId, pageNumber: 1, pageSize: 1 })

  if (groupNoticeList.rows.length) {
    const { noticeId, noticeCreateUid, content, translateContent, topStatus } = groupNoticeList.rows[0]

    groupModule.dispatch(
      updateGroup(groupId, {
        announcement: {
          id: noticeId,
          publisherUserId: noticeCreateUid,
          content,
          translateContent,
          isShow: true,
          isRead: false,
        },
      }),
    )
  } else {
    groupModule.dispatch(updateGroup(groupId, { announcement: undefined }))
  }
}

// 查询单个群公告
export const getGroupNoticeOne = async (params: GroupNoticeDetailParams) => {
  try {
    return await bizClient.group.queryGroupNotice(params)
  } catch (e) {
    console.error("查询单个群公告异常", params, e)

    return undefined
  }
}

/**
 * 删除群公告
 *
 * @param paramGroupId 群组 ID
 * @param paramNoticeId 群公告 ID
 * @returns 是否删除公告成功
 */
export const deleteGroupNotice: DeleteGroupNoticeFunction = async (paramGroupId, paramNoticeId) => {
  return bizClient.group.delGroupNotice(String(paramGroupId), String(paramNoticeId), String(session.userId))
}

/**
 * 更新群公告
 *
 * @param paramNoticeId 群公告Id
 * @param paramGroupId 群组ID
 * @param paramNoticeContent 群公告内容
 * @param paramTranslateContent 群公告译文内容
 * @param paramStatus 是否置顶 （1：置顶，0：取消置顶）
 * @returns 是否更新群公告成功
 */
export const updateGroupNotice: UpdateGroupNoticeFunction = async (
  paramNoticeId,
  paramGroupId,
  paramNoticeContent,
  paramTranslateContent,
  paramStatus,
) => {
  return bizClient.group.updateGroupNotice(
    String(paramNoticeId),
    String(paramGroupId),
    String(session.userId),
    paramNoticeContent,
    paramTranslateContent,
    paramStatus,
  )
}

/**
 * 修改群组头像
 *
 * @param paramGroupId 群组 ID
 * @param avatar 头像文件
 * @returns 是否成功
 */
export const updateGroupAvatar: UpdateGroupAvatarFunction = async (paramGroupId, avatar) => {
  // const { AVATAR_GROUP = "" } = generateFileName()
  const res = await uploadMediaFile({
    file: avatar,
    uploadType: "AVATAR_GROUP",
  })

  if (!res) return false

  const { thumbnailUri } = res

  return bizClient.group.updateGroupAvatar(String(paramGroupId), thumbnailUri)
}

/**
 * 修改群组名称
 *
 * @param paramGroupId 群组 ID
 * @param paramGroupName 群组名称
 * @returns 是否成功
 */
export const updateGroupName: UpdateGroupNameFunction = async (paramGroupId, paramGroupName) => {
  return bizClient.group.groupName(String(paramGroupId), paramGroupName)
}

/**
 * 修改群昵称
 *
 * @param paramGroupId 群组 ID
 * @param paramGroupNickname 群昵称
 * @returns 是否成功
 */
export const updateGroupNickname: UpdateGroupNicknameFunction = async (paramGroupId, paramGroupNickname) => {
  return bizClient.group.groupNickName(String(paramGroupId), paramGroupNickname)
}

/**
 * 退出群组
 *
 * @param paramGroupId 群组 ID
 * @returns 是否成功
 */
export const quitGroup = async (paramGroupId: EntityId) => {
  return bizClient.group.quitGroup(String(paramGroupId))
}

/**
 * 设置/取消群管理员
 *
 * @param groupId  群组ID
 * @param groupMemberUidList  群成员用户Uid
 * @param admin 是否为群管理员
 * @returns 是否成功
 */
export const groupAdminMember: GroupAdminMember = async (
  groupId: EntityId,
  groupMemberUidList: EntityId[],
  admin: boolean,
) => {
  return bizClient.group.groupAdminMember(groupId, groupMemberUidList, admin ? 1 : 2)
}

/**
 * 设置群组单人禁言状态
 *
 * @param groupId 群组 ID
 * @param userIds 禁言用户 ID 列表
 * @param muted 是否开启禁言
 * @param durationMinute 禁言时长，单位分钟（永久禁言为 -1）
 * @returns 群组单人禁言状态的响应
 */
export const saveGroupMemberMuteDuration = async (
  groupId: EntityId,
  userIds: EntityId[],
  muted: boolean,
  durationMinute = 0,
) => {
  return bizClient.group.saveGroupMemberForbid(
    durationMinute,
    userIds.map((id) => String(id)),
    String(groupId),
    muted ? 1 : 0,
    session.userId,
  )
}
// 删除 某个群成员的所有消息
export const deleteGroupMemberMessages = async (groupId: string, userIds: string[]) => {
  return bizClient.group.deleteGroupMemberAllMsg(groupId, session.userId, userIds, "")
}

/**
 * 解散群组
 *
 * @param paramGroupId 群组 ID
 * @returns 是否成功
 */
export const disbandGroup = async (paramGroupId: EntityId) => {
  return bizClient.group.dissolutionGroup(paramGroupId)
}

/**
 * 转让群主
 *
 * @param paramGroupId 群组 ID
 * @param paramOwnerUid 新群主用户 ID
 * @returns 是否成功
 */
export const transferGroupOwner: TransferGroupOwnerFunction = async (paramGroupId, paramOwnerUid) => {
  return bizClient.group.groupTransferOwner(String(paramGroupId), String(paramOwnerUid))
}

/**
 * 是否开启全员禁言
 *
 * @param groupId 群组 ID
 * @param operationType [1:开启,0:关闭]
 * @returns 是否成功
 */
export const groupForbidSendMsg: GroupForbidSendMsgFunction = async (groupId, operationType) => {
  return bizClient.group.groupForbidSendMsg(groupId, operationType ? 1 : 0)
}

/**
 * 切换开启群私密
 *
 * @param groupId 群组 ID
 * @param status 是否开启群私密
 * @returns 是否成功
 */
export const toggleGroupPrivate = async (groupId: EntityId, status: boolean) => {
  return bizClient.group.toggleGroupPrivate(groupId, status ? GROUP_PRIVATE_ENUM.OPEN : GROUP_PRIVATE_ENUM.CLOSE)
}

/**
 * 切换开启群邀请
 *
 * @param groupId 群组 ID
 * @param status 是否开启群邀请
 * @returns 是否成功
 */
export const toggleGroupInvitation = async (groupId: EntityId, status: boolean) =>
  bizClient.group.toggleGroupInvitation(groupId, status ? GROUP_INVITATION_ENUM.OPEN : GROUP_INVITATION_ENUM.CLOSE)

/**
 *
 * @param groupId 群组 ID
 * @param status 是否群关闭音视频
 * @returns 是否成功
 */
export const toggleGroupTurnOffAudioAndVideo = async (groupId: EntityId, status: boolean) =>
  bizClient.group.toggleGroupTurnOffAudioAndVideo(
    groupId,
    status ? GROUP_INVITATION_ENUM.OPEN : GROUP_INVITATION_ENUM.CLOSE,
  )

/**
 * 切换开启历史消息
 *
 * @param groupId 群组 ID
 * @param status 是否开启群邀请
 * @returns 是否成功
 */
export const toggleGroupIsShowHistory = async (groupId: EntityId, status: boolean) =>
  bizClient.group.toggleGroupIsShowHistory(groupId, status ? GROUP_INVITATION_ENUM.OPEN : GROUP_INVITATION_ENUM.CLOSE)

/**
 *
 * @param groupId 群组 ID
 * @param status 是否开启群提示
 * @returns 是否成功
 */
export const toggleGroupPrompt = async (groupId: EntityId, status: boolean) =>
  bizClient.group.toggleGroupPrompt(groupId, status ? GROUP_INVITATION_ENUM.OPEN : GROUP_INVITATION_ENUM.CLOSE)

// 关闭群二维码
export const toggleGroupCode = async (groupId: EntityId, isShowQrCode: boolean) =>
  bizClient.group.toggleGroupCode(groupId, isShowQrCode ? GROUP_INVITATION_ENUM.CLOSE : GROUP_INVITATION_ENUM.OPEN)

// 获取当前群所有在线群成员
export const fetchAllGroupOnlineMembers = async (groupId: string) => {
  try {
    return await bizClient.groupMember.getGroupOnlineMembers(groupId)
  } catch (error) {
    return undefined
  }
}

// 获取群获取等级规则
export const fetchGroupActivityLevelRules = async (groupId?: string) => {
  try {
    return await bizClient.group.groupActivityLevelRules(groupId)
  } catch (error) {
    return {} as GroupActivityLevelRulesResponse
  }
}

// 是否开启群活跃等级展示
export const toggleGroupActivityLevelShow = ({ groupId, status }: { groupId: string; status: boolean }) => {
  return bizClient.group.toggleGroupActivityLevelShow({
    groupId,
    isActiveEnabled: status ? GROUP_SWITCH_ENUM.OPEN : GROUP_SWITCH_ENUM.CLOSE,
  })
}

// 是否允许增量更新，服务端返回时间间隔，超过间隔才可以增量获取
const isAllowSyncActivityScore = (lastSyncTime?: number) => {
  if (!lastSyncTime) return true

  const nowTimestamp = Date.now()
  // 时间间隔
  const memberActivePointsInterval =
    Storage.get(OssStorage.HTTP_NETWORK)?.data.member_active_points_interval || MEMBER_ACTIVE_INTERVAL
  const syncInterval = memberActivePointsInterval * 1000

  return nowTimestamp - lastSyncTime >= syncInterval
}

// 增量获取当前群成员活跃积分
export async function syncGroupMembersActivityScore(groupId: string) {
  let tempPageNumber = 1
  let clientReturnTime = ""
  // 上次更新时间
  const lastUpdate = await getMemberActivityScoreLatestUpdateTime(groupId)
  const lastUpdateTime = lastUpdate ? Number(lastUpdate) : undefined

  // 是否允许增量更新，服务端返回时间间隔，超过间隔才可以增量获取
  if (!isAllowSyncActivityScore(lastUpdateTime)) return

  const fetchData = async ({
    groupId,
    lastSyncTime,
    pageNumber = 1,
    pageSize = 500,
  }: {
    groupId: string
    lastSyncTime?: number
    pageNumber?: number
    pageSize?: number
  }) => {
    try {
      const res = await bizClient.groupMember.syncGroupMemberActivityScore({
        groupId,
        lastSyncTime,
        pageNumber,
        pageSize,
      })

      if (!res || !res.data) return

      const { data: activityData, clientTime } = res
      const memberScoreList = activityData.records

      if (activityData.current === 1) {
        clientReturnTime = clientTime
      }

      if (memberScoreList && memberScoreList.length) {
        // 获取本地群成员数据
        const groupMembers = (await getAllGroupChatMembers(groupId)) || []
        const groupMemberIds = groupMembers.map((member) => member.userId)
        // 积分数据
        const updateMembers = memberScoreList
          .filter((member) => groupMemberIds.includes(member.memberUid))
          .map(
            (member) =>
              ({
                id: String(groupId) + String(member.memberUid),
                groupId: String(groupId),
                userId: String(member.memberUid),
                activityScore: member.activityScore,
              } as IGroupChatMember),
          )
        // 更新本地活跃分数据
        await updateManyGroupChatMembers(updateMembers, ["activityScore"])
      }

      if (memberScoreList.length < pageSize) return

      tempPageNumber = tempPageNumber + 1
      await fetchData({ groupId, lastSyncTime, pageNumber: tempPageNumber })
    } catch (e) {
      return
    }
  }

  try {
    await fetchData({ groupId, lastSyncTime: lastUpdateTime, pageNumber: tempPageNumber })

    if (clientReturnTime) {
      // 数据更新完毕，记录增量时间
      await setMemberActivityScoreSyncTime(groupId, String(clientReturnTime))
      // 更新状态数据
      const groupMembersRes = await getAllGroupChatMembers(groupId)

      if (groupMembersRes) {
        const allMembers = getMembersArrToObj(groupMembersRes)
        groupModule.dispatch(setMembers(groupId, allMembers, true))
      }
    }
  } catch (e) {
    console.log(e)
  }
}
