import { showToast } from "~/components/UncappedToast"
import { FETCH_FRIEND_PAGE_SIZE, getSystemDefaultAvatars } from "~/constant"
import { buildConversationId, User } from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import type {
  addOrRemoveFromBlockListFunction,
  CreateQuickApplicationsFunction,
  DeleteFriendFunction,
  DeleteQuickApplicationsFunction,
  FetchBlockListFunction,
  FetchFriendsFunction,
  FetchUserFunction,
  QuickApplicationsListFunction,
  SearchUsersByKeywordFunction,
  UpdateAvatarFunction,
  UpdateFriendRemarksDescriptionsFunction,
  UpdateNicknameFunction,
} from "~/services/api"
import { PaginationType } from "~/services/api"
import { encryptPassword } from "~/services/java/login"
import { session } from "~/session"
import {
  fetchUserModel,
  setBlockUsers,
  setSearchUsersByKeyword,
  setUsers,
  updateConversationDB,
  updateUser,
  userModule,
} from "~/StateManager"
import { getLastMessageByConversationIdDB } from "~/StateManager/Init/loadMessage"
import { useFriendGroupStore } from "~/stores/friendGroups/index"
import {
  clearConversationMessagesBeforeTime,
  deleteManyUsers,
  EntityId,
  genCache,
  getRecursionAllUsers,
  getUserLatestUpdateTime,
  pinyinLetter,
  setUserLatestSyncTime,
  updateManyUsers,
  uploadMediaFile,
} from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { SearchUserByUserNameResponse } from "./biz-sdk/SearchService"
import { authClient, bizClient, userClient } from "./clients"
import { CreateParams, UpdateParams } from "./user-sdk/QuickApplicationsService"

// 用户拉黑状态缓存 Map
const userBlockedStateCache = new Map<EntityId, boolean>()

/**
 * 抓取用户
 *
 * @param paramUserId 用户名 ID 参数
 * @param withFriend 是否包括好友
 * @returns 抓取到的用户
 */
export const fetchUser: FetchUserFunction = async (paramUserId, withFriend) => {
  const {
    userUid: id,
    userName,
    nickname,
    avatar: rawAvatar,
    roleId,
    roleName,
    roleNameEn,
  } = await bizClient.user.userInfo(String(paramUserId))
  let doNotDisturbed = false
  let stickToToped = false
  let remarks = ""
  let description = ""
  let status

  // 有可能认定的好友，不存在，所以不用更新
  let isWithFriend = withFriend

  if (isWithFriend) {
    try {
      const {
        msgNoPromt,
        msgTop,
        remarks: remark,
        descRemark,
        status: friendStatus,
      } = await bizClient.friend.detailByUserUidAndFriendUserUid(String(paramUserId))
      remarks = remark
      description = descRemark
      doNotDisturbed = msgNoPromt === 1
      stickToToped = msgTop === 1
      status = friendStatus
    } catch (error: any) {
      isWithFriend = false
      status = 0
    }
  }

  // 移除协议、主机名、端口和文件下载端点路径前缀
  const avatar = rawAvatar.replace(/^.*?uri=/, "")
  const user = {
    id,
    // username: decryptByAES(userName, DECRYPT_USER_NAME_KEY),
    username: userName,
    nickname,
    avatar,
    doNotDisturbed,
    stickToToped,
    remarks,
    description,
    roleId,
    roleName,
    roleNameEn,
    status,
  }
  fetchUserModel({ id, user, withFriend: isWithFriend })

  return user
}

/**
 * 更新用户昵称
 *
 * @param nickname 昵称
 */
export const updateNickname: UpdateNicknameFunction = async (nickname) => {
  await bizClient.user.updateNickname(nickname)
}

/**
 * 更新用户头像
 *
 * @param avatar 头像文件
 */
export const updateAvatar: UpdateAvatarFunction = async (avatar) => {
  // const { AVATAR = "" } = generateFileName()
  const res = await uploadMediaFile({
    file: avatar,
    uploadType: "AVATAR",
  })

  if (!res) return

  const { path } = res

  await bizClient.user.updateAvatar(path)
}

/**
 * 通过关键词搜索用户
 *
 * @param paramKeyword
 * @returns 搜索到的用户列表
 */
export const searchUsersByKeyword: SearchUsersByKeywordFunction = async (paramKeyword) => {
  try {
    // 判断搜索的是否为自己
    const isSelf = paramKeyword === session.username

    if (isSelf) {
      userModule.dispatch(setSearchUsersByKeyword([]))

      return "self"
    }

    const res = await bizClient.search.searchUserByUserName(paramKeyword).catch((e) => {
      if (e.message === "用户不存在") {
        //拦截后端错误 我觉得这里后端应该不返回错误的形式
        return [] as unknown as SearchUserByUserNameResponse
      }

      throw e //继续抛出其他错误
    })

    if (!res) {
      userModule.dispatch(setSearchUsersByKeyword([]))

      return
    }

    const { userUID: id, userName, nickname, roleId, avatar: rawAvatar } = Array.isArray(res) ? res[0] || {} : res
    // 移除协议、主机名、端口和文件下载端点路径前缀
    const avatar = rawAvatar?.replace(/^.*?uri=/, "")

    const result = {
      id,
      // username: decryptByAES(userName, DECRYPT_USER_NAME_KEY),
      username: userName,
      nickname,
      avatar,
      roleId,
      ...genCache(),
    }

    fetchUserModel({ id, user: result })
    userModule.dispatch(setSearchUsersByKeyword([id]))
  } catch (error) {
    return Promise.reject(error)
  }
}

/**
 * 抓取好友 列表
 *
 * @returns 抓取到的好友 列表
 */
export const fetchFriends: FetchFriendsFunction = async ({
  pageNumber = 1,
  pageSize = FETCH_FRIEND_PAGE_SIZE,
}: PaginationType) => {
  // 上次更新时间
  let friendListUpdateTime: number | undefined = undefined

  try {
    const userLatestUpdateTime = await getUserLatestUpdateTime()

    if (userLatestUpdateTime) {
      friendListUpdateTime = Number(userLatestUpdateTime)
    }

    const clientTime = await getFriendList({ pageNumber, pageSize, syncTime: friendListUpdateTime })

    if (clientTime) {
      await setUserLatestSyncTime(clientTime)
    }

    const resFriends = await getRecursionAllUsers()

    if (resFriends) {
      userModule.dispatch(setUsers(resFriends, "users"))
    }
  } catch (e) {
    console.log(e)
  }
}

// 更新好友在线状态
export async function updateAllOnlineFriendStatus() {
  let friendIds: string[] = []

  const fetchData = async (pageNumber = 1, pageSize = 500) => {
    try {
      const { rows } = await bizClient.friend.getAllOnlineFriendIds({ pageNumber, pageSize })

      friendIds = friendIds.concat(rows)
      // 记录在线的好友
      useFriendGroupStore.getState().setOnlineFriendIds(rows)

      if (rows.length < 500) return

      await fetchData(pageNumber + 1)
    } catch (e) {
      return
    }
  }

  // 加载所有数据
  await fetchData()

  return friendIds
}

// 获取全部好友列表
async function getFriendList(params: PaginationType): Promise<string> {
  try {
    const { pageNumber = 1, pageSize = FETCH_FRIEND_PAGE_SIZE, syncTime } = params
    const { data, clientTime } = await bizClient.friend.list(pageNumber, pageSize, syncTime)
    const { rows } = data

    if (!rows || !rows.length) return ""

    const friends: User[] = [],
      deleteFriends: User[] = []
    rows.forEach((user) => {
      const {
        friendUserUID,
        userName,
        nickname,
        nicknamePinyin,
        avatar,
        descRemark: description,
        remarks,
        remarksPinyin,
        msgNoPromt,
        msgTop,
        onlineStatus,
        disableStatus,
        ugUuid,
        roleId,
        roleName,
        roleNameEn,
        status,
      } = user

      const formatUser = {
        id: friendUserUID,
        // username: decryptByAES(userName, DECRYPT_USER_NAME_KEY),
        username: userName,
        nickname,
        nicknamePinyin,
        avatar: getSystemDefaultAvatars(friendUserUID) ?? avatar,
        remarks,
        remarksPinyin,
        description,
        doNotDisturbed: msgNoPromt === 1,
        stickToToped: msgTop === 1,
        onlineStatus: onlineStatus === 1,
        disableStatus,
        ugUuid,
        roleId,
        roleName,
        roleNameEn,
        status,
        nicknameSort: pinyinLetter(nickname),
      }

      if (status === 1) {
        friends.push(formatUser)
      } else {
        deleteFriends.push(formatUser)
      }
    })

    if (friends.length) {
      // 增量更新数据
      await updateManyUsers(friends)
    }

    if (deleteFriends.length) {
      const deleteFriendIds = deleteFriends.map((friend) => friend.id)
      // 更新本地数据
      await deleteManyUsers(deleteFriendIds)
    }

    if (pageNumber === 1 && friends.length) {
      userModule.dispatch(setUsers(friends, "users"))
    }

    if (rows.length < pageSize) {
      return clientTime
    }

    return getFriendList({ ...params, pageNumber: pageNumber + 1 })
  } catch (e) {
    console.log("获取好友数据异常", e)

    return ""
  }
}

/**
 * 删除好友
 *
 * @param paramUserId 好友的用户 ID 参数
 */
export const deleteFriend: DeleteFriendFunction = async (paramUserId) => {
  await bizClient.friend.deleteFriend(paramUserId)
}

/**
 * 抓取黑名单列表
 *
 * @returns 抓取到的黑名单列表
 */
export const fetchBlockListFriends: FetchBlockListFunction = async () => {
  const blocklist = await bizClient.friend.friendBlockList()
  // @ts-ignore
  userModule.dispatch(setBlockUsers(blocklist))
}

/**
 * 黑名单列表添加/移除好友
 */
export const addOrRemoveFromBlockList: addOrRemoveFromBlockListFunction = async (paramUserId, addOrRemove) => {
  await bizClient.friend.friendBlock(paramUserId, addOrRemove ? 1 : 0)
}

/**
 * 更新用户备注于描述
 * @param paramUserId
 * @param paramDescRemarks
 * @param paramRemarks
 */
export const updateFriendRemarksDescriptions: UpdateFriendRemarksDescriptionsFunction = async (
  paramUserId,
  paramDescRemarks,
  paramRemarks,
) => bizClient.friend.updateFriendRemarksDescriptions(paramUserId, paramDescRemarks, paramRemarks)

export const quickApplicationsList: QuickApplicationsListFunction = async ({
  pageNumber,
  pageSize,
}: PaginationType) => {
  const res = await userClient.quickApplications.list({ pageNumber, pageSize })

  return res.items.map((item) => {
    return {
      id: item.qaUuid,
      avatar: item.qaAppPic,
      name: item.qaName,
      url: item.qaAppUrl,
      operatorUid: item.qaOwnerUid,
      isOpenPassword: item.qaPwdOpen === 1,
    }
  })
}

export const createQuickApplications: CreateQuickApplicationsFunction = async ({
  avatar,
  url,
  name,
  password,
  isOpenPassword,
}: CreateParams) => {
  const res = await userClient.quickApplications.create({
    avatar,
    url,
    name,
    password,
    isOpenPassword,
  })

  return {
    id: res.qaUuid,
    avatar: res.qaAppPic,
    name: res.qaName,
    url: res.qaAppUrl,
    operatorUid: res.qaOwnerUid,
    isOpenPassword: res.qaPwdOpen === 1,
    isCreateSuccess: !!res.qaUuid,
  }
}

export const deletedQuickApplications: DeleteQuickApplicationsFunction = async (id: EntityId) => {
  const isDeletedSuccess = await userClient.quickApplications.deleted(id)

  return {
    isDeletedSuccess,
    id,
  }
}

export const quickApplicationDetail = async (id: EntityId, password: string) => {
  try {
    const result = await userClient.quickApplications.detail(id, password)

    return {
      id: result.qaUuid,
      avatar: result.qaAppPic,
      name: result.qaName,
      url: result.qaAppUrl,
      operatorUid: result.qaOwnerUid,
      password: result.qaPwd,
      isOpenPassword: result.qaPwdOpen === 1,
    }
  } catch (e: any) {
    throw new Error(e?.message)
  }
}

export const updateQuickApplication = async ({
  id,
  avatar,
  url,
  name,
  password,
  oldPassword,
  isOpenPassword,
}: UpdateParams) => {
  const res = await userClient.quickApplications.update({
    id,
    avatar,
    url,
    name,
    oldPassword,
    password,
    isOpenPassword,
  })

  return {
    id: res.qaUuid,
    avatar: res.qaAppPic,
    name: res.qaName,
    url: res.qaAppUrl,
    operatorUid: res.qaOwnerUid,
    isOpenPassword: res.qaPwdOpen === 1,
  }
}

/**
 * 更新用户信息
 *
 * @param paramUserId 用户名 ID 参数
 * @returns 用户信息
 */
export const fetchUserInfo = async (paramUserId: EntityId) => {
  try {
    const userInfo = await bizClient.friend.detailByUserUidAndFriendUserUid(String(paramUserId))

    // 如果存在聊天记录清空记录，则清空本地对应的数据
    if (userInfo.canMsgTime) {
      const conversationId = buildConversationId(CONVERSATION_TYPE.FRIEND, paramUserId)
      clearConversationMessagesBeforeTime({
        conversationId,
        timestamp: userInfo.canMsgTime,
      })
      const conversationLastMessage = await getLastMessageByConversationIdDB(conversationId)

      // 判断是否清空会话最后一条消息
      if (conversationLastMessage && conversationLastMessage.timestamp <= userInfo.canMsgTime) {
        updateConversationDB(conversationId, { latestMessageId: undefined })
      }
    }

    // 更新用户信息到状态管理
    userModule.dispatch(updateUser(paramUserId, userInfo))

    return userInfo
  } catch (e) {
    console.log(e)

    return
  }
}

/**
 * 更新好友拉黑状态
 *
 * @param paramUserId 用户名 ID 参数
 * @returns 用户信息
 */
export const updateUserBlocked = async (paramUserId: EntityId) => {
  try {
    // 获取好友拉黑状态
    const blackState = await bizClient.friend.getBlackState(String(paramUserId))

    // 获取缓存的拉黑状态
    const cachedBlackState = userBlockedStateCache.get(paramUserId)

    // 只有当拉黑状态发生变更时才更新
    if (cachedBlackState !== blackState) {
      // 更新缓存
      userBlockedStateCache.set(paramUserId, blackState)

      // 更新用户信息到状态管理
      userModule.dispatch(updateUser(paramUserId, { blocked: blackState }))
    }
  } catch (e) {
    console.log(e)
  }
}

// 获取用户是否设置设备安全码
export const getUserHasSecurityCode = async () => {
  try {
    const userInfo = await bizClient.user.userInfo(session.userId)

    return userInfo.hasSecurityCode
  } catch (e) {
    return false
  }
}

// 设置用户设备安全码
export const saveDeviceSecurityCode = async (securityCode: string) => {
  if (!securityCode) return false

  try {
    const encryptKey = await authClient.login.generateEncryptKeyV2()
    const encryptedSecurityCode = encryptPassword(encryptKey, securityCode)

    return await authClient.user.saveDeviceSecurityCode({ encryptKey, securityCode: encryptedSecurityCode })
  } catch (error: any) {
    if (isShowErrorMessage(error)) {
      showToast(error.message)
    }

    return false
  }
}

// 更新用户设备安全码
export const updateDeviceSecurityCode = async ({
  securityCode,
  originalSecurityCode,
}: {
  securityCode: string
  originalSecurityCode: string
}) => {
  if (!securityCode || !originalSecurityCode) return false

  try {
    const encryptKey = await authClient.login.generateEncryptKeyV2()
    const encryptedSecurityCode = encryptPassword(encryptKey, securityCode)
    const encryptedOriginalSecurityCode = encryptPassword(encryptKey, originalSecurityCode)

    return await authClient.user.updateDeviceSecurityCode({
      encryptKey,
      securityCode: encryptedSecurityCode,
      originalSecurityCode: encryptedOriginalSecurityCode,
    })
  } catch (error: any) {
    if (isShowErrorMessage(error)) {
      showToast(error.message)
    }

    return false
  }
}

// 关闭用户设备安全码
export const closeDeviceSecurityCode = async ({
  securityCode,
  password,
}: {
  securityCode?: string
  password?: string
}) => {
  try {
    const encryptKey = await authClient.login.generateEncryptKeyV2()
    let encryptedPassword = ""
    let encryptedSecurityCode = ""

    if (securityCode) {
      encryptedSecurityCode = encryptPassword(encryptKey, securityCode)
    }

    if (password) {
      encryptedPassword = encryptPassword(encryptKey, password)
    }

    const closeStatus = await authClient.user.closeDeviceSecurityCode({
      encryptKey,
      originalSecurityCode: encryptedSecurityCode,
      password: encryptedPassword,
    })

    return {
      isSuccess: closeStatus,
      isSecurityCodeError: false,
    }
  } catch (error: any) {
    let isSecurityCodeError = false

    // 安全码错误，计入失败次数
    if ([40069, 40074].includes(error.code)) {
      isSecurityCodeError = true
    }

    if (!isSecurityCodeError && isShowErrorMessage(error)) {
      showToast(error.message)
    }

    return {
      isSuccess: false,
      isSecurityCodeError,
      message: error.message,
    }
  }
}
