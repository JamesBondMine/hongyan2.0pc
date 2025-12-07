import { t } from "i18next"

import type { User } from "~/entities"
import { UserRoleConfigKeys } from "~/entities"
import type { FetchUserFunction } from "~/services/api"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import {
  addUser,
  updateUser,
  updateUserInvitationsNum,
  updateUserInvitationsUpdateTime,
  userModule,
  useUserModel,
} from "~/StateManager"
import { EntityId } from "~/utils"

/**
 * 返回当前用户
 *
 * @returns 当前用户或 undefined
 */
export const useCurrentUser = (): User | undefined => {
  // const usersList = useUserModel("users")

  // return usersList[session.userId]
  return useUserModel("users")[session.userId]
  // return useUserModel("users").get(session.userId)
}

/**
 * 根据 ID 获取单个用户
 */
export const getUserById = (id: EntityId): User | undefined => {
  if (!id) return undefined

  return userModule.getState().users[id]
  // return userModule.getState().users.get(String(id))
}

export const useGetUserById = (id: EntityId): User | undefined => {
  return useUserModel("users")[id]
}

/**
 * 根据 ID 获取单个好友
 */
export const getFriendById = (id: EntityId | undefined): User | undefined => {
  if (!id) return undefined

  return userModule.getState().friends[id]
  // return userModule.getState().friends.get(String(id))
}

/**
 * fetchUser 操作去更新用户或者添加用户
 */
export const fetchUserModel = async ({
  id,
  user,
  withFriend,
}: {
  id: EntityId
  user: User
  withFriend?: boolean
}): Promise<void> => {
  if (!id) return

  const dispatchAction = withFriend ? updateUser : addUser
  userModule.dispatch(dispatchAction(id, user))
}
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
    nicknamePinyin,
    avatar: rawAvatar,
    roleId,
    roleName,
    roleNameEn,
  } = await bizClient.user.userInfo(String(paramUserId))

  let doNotDisturbed = false
  let stickToToped = false
  let remarks = ""
  let description = ""
  let status, remarksPinyin
  // 有可能认定的好友，不存在，所以不用更新
  let isWithFriend = withFriend

  if (isWithFriend) {
    try {
      const {
        msgNoPromt,
        msgTop,
        remarks: remark,
        remarksPinyin: remarkPinyin,
        descRemark,
        status: friendStatus,
      } = await bizClient.friend.detailByUserUidAndFriendUserUid(String(paramUserId))
      remarks = remark
      remarksPinyin = remarkPinyin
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
  const avatar = rawAvatar ? rawAvatar.replace(/^.*?uri=/, "") : ""
  const user = {
    id,
    // username: decryptByAES(userName, DECRYPT_USER_NAME_KEY),
    username: userName,
    nickname,
    nicknamePinyin,
    avatar,
    doNotDisturbed,
    stickToToped,
    remarks,
    remarksPinyin,
    description,
    roleId,
    roleName,
    roleNameEn,
    status,
  }
  // 更新好友信息
  fetchUserModel({ id, user, withFriend: isWithFriend })

  return user
}

/**
 * 获取当前用户配置信息
 *
 * @param paramUserId 用户名 ID 参数
 * @param withFriend 是否包括好友
 * @returns 抓取到的用户
 */
export const getCurUser = async (paramUserId: string) => {
  const user = await bizClient.user.userInfo(String(paramUserId))

  // 返回解密用户名信息
  // return { ...user, userName: decryptByAES(user.userName, DECRYPT_USER_NAME_KEY) }
  return user
}

/**
 * 隐私设置-离线时长设置
 *
 * @param paramUserId 用户名 ID 参数
 * @param withFriend 是否包括好友
 * @returns 抓取到的用户
 */
export const getShowOffLineStatus = async (paramUserId: string) => {
  const user = await bizClient.user.setShowOffLineStatus(String(paramUserId))

  return user
}

export const getOnlineStatus = (lastOfflineTime: string) => {
  if (!lastOfflineTime) return ""

  const now: Date = new Date()
  const lastOffline: Date = new Date(lastOfflineTime)
  const timeDiffInMs: number = now.getTime() - lastOffline.getTime()
  const minutesDiff: number = timeDiffInMs / (1000 * 60)
  const hoursDiff: number = minutesDiff / 60

  // 当前在线（离线时间小于15分钟）
  if (minutesDiff < 15) {
    return t("15分钟内在线")
  }
  // 15分钟前在线（离线时间大于等于15分钟且小于30分钟）
  else if (minutesDiff < 30) {
    return t("X分钟前在线", { minutes: 15 })
  }
  // 30分钟前在线（离线时间大于等于30分钟且小于1小时）
  else if (minutesDiff < 60) {
    return t("X分钟前在线", { minutes: 30 })
  }
  // N小时前在线（离线时间大于等于1小时且小于24小时）
  else if (hoursDiff < 24) {
    const hours = Math.floor(hoursDiff)

    return t(`X小时前在线`, { hours })
  }
  // 日期在线（离线时间大于等于24小时，展示对应的日期）
  else {
    const month = lastOffline.getMonth() + 1 // 月份从0开始，需要+1
    const day = lastOffline.getDate()

    return t("X月X日前在线", { month, day })
  }
}

// // 测试
// const lastOfflineTime = "2024-02-18T12:00:00"; // 假设最近一次下线时间为 2024-02-18 12:00:00
// const onlineStatus = getOnlineStatus(lastOfflineTime);
// console.log(onlineStatus);

// 更新好友邀请未读数
export const updateInvitationsUnReadNum = (num: number) => {
  userModule.dispatch(updateUserInvitationsNum(num))
}

// 更新好友邀请通知列表更新时间
export const updateInvitationsUpdateTime = (time: string) => {
  userModule.dispatch(updateUserInvitationsUpdateTime(time))
}

// 查询角色权限
export const queryUserRoleConfig = (key: UserRoleConfigKeys) => {
  const isShowTranslation = userModule.getState().currentUserRoleConfig?.[key]?.configValue

  return isShowTranslation !== false
}
