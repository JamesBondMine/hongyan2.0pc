import { CONVERSATION_TYPE } from "~/proto"
import type { Entity, EntityId } from "~/utils"

import type { EntityPopup, WithFriendProfileDialog } from "./popup"

export enum UserDisableStatus {
  ACCOUNT_CANCELLATIONS = 4, // 用户注销
}

/**
 * 用户通用 entity
 */
export type BaseUser = Entity<{
  // 用户的用户名
  username: string
  // 用户的昵称
  nickname: string
  // 用户头像的 URL
  avatar: string
  // 用户的备注
  remarks?: string
  roleId?: number
  // 用户所属角色
  roleName?: string
  roleNameEn?: string
  // 活跃分数
  activityScore?: number
}>

/**
 * 用户 entity
 */
export type IUser = BaseUser & {
  // 用户的昵称拼音
  nicknamePinyin?: string
  // 用户的备注拼音
  remarksPinyin?: string
  // 用户角色
  role?: string
  // 用户的描述
  description?: string
  // 是否在黑名单
  blocked?: boolean
  // 是否设置了勿扰模式
  doNotDisturbed?: boolean
  // 是否置顶
  stickToToped?: boolean
  // 是否在线
  onlineStatus?: boolean
  // 注销操作人 ID
  operatorsId?: string
  // 撤销状态
  disableStatus?: UserDisableStatus
  // 分组 ID
  ugUuid?: string | null
  // 隐藏角色标签
  hiddenRoleLabel?: boolean
  // 离线时长配置
  showOfflineStatus?: number
  // 用户关系
  status?: number
  // 用户 IP
  latestIp?: string
  // 用户 地址
  latestArea?: string
}

/**
 * 会话用户 entity
 */
export type IUserType = IUser & {
  type: CONVERSATION_TYPE
}

/**
 * 用户带更新时间 entity
 */
export type User = IUser & {
  // 在DB记录，好友列表更新时间
  friendListUpdateTime?: number
  type?: string
  name?: string
  isRobot?: boolean
}

/**
 * #分组用户 specialArr
 */
export type UserSpecial = User & { initialLetter: string }

/**
 * 用户弹窗
 */
export type UserPopup = EntityPopup<User>

/**
 * 用户资料弹窗
 */
export type UserFriendProfilePopup = EntityPopup<User> & WithFriendProfileDialog

export type QuickApplication = Entity<{
  qaAppPic: string
  qaAppUrl: string
  qaName: string
  qaOwnerUid: EntityId
  qaPwd: string
  qaPwdOpen: number
  qaUuid: string
}>

export type NewQuickApplication = Entity<{
  avatar: string
  name: string
  url: string
  password: string
  isOpenPassword: number | string
  operatorUid: EntityId
}>

export type RawQuickApplication = Entity<{
  avatar: string
  name: string
  url: string
  password?: string
  operatorUid: EntityId
  isOpenPassword: boolean
}>

// 用户角色

export type UserRoleConfig = {
  roleName: string
  enName: string
  authorityKey: string
  configValue: string | boolean
  configData: string
}

export type UserRoleConfigKeys =
  | "groupHairAssistant"
  | "showGroupPersonNum"
  | "createGroup"
  | "upFile"
  | "groupSecurity"
  | "allowAddFriend"
  | "deleteMessage"
  | "showHeadLogo"
  | "showRoleName"
  | "remoteDeleteMessage"
  | "upImageVideoFile"
  | "allowOnlineGuIds"
  | "showUserRead"
  | "isShowFileAssistant"
  | "visibleUserIpOnPc"
  | "translation_switch"

export type UserRoleAllConfig = Record<UserRoleConfigKeys, UserRoleConfig>
