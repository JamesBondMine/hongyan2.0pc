import { GROUP_SWITCH_ENUM } from "~/constant"
import { CONVERSATION_TYPE } from "~/proto"
import { GroupNotificationsReqListResponseItem } from "~/services/java/biz-sdk/GroupService"
import type { Entity, EntityId } from "~/utils"

import type { EntityPopup } from "./popup"
import { BaseUser } from "./user"

/**
 * 群组状态
 */
export type GroupStatus = "BANNED" | "NORMAL" | "DELETED"

/**
 * 群组角色
 */
export type GroupRole = "OWNER" | "ADMIN" | "MEMBER"

/**
 * 群组成员
 */
export type BaseGroupMember = BaseUser & {
  title?: string
  userNickname?: string // 用户原始昵称
  role: GroupRole
  // 是否被禁言
  muted?: boolean
  // 禁言时长
  duration?: number
  // 是否 是群私密
  isPrivateChat?: boolean
  // 增量更新会返回，提示此用户是否被删除
  isDel?: string
}

/**
 * 群组成员
 */
export type GroupMember = BaseGroupMember

/**
 * 群组成员
 */
export type IGroupChatMember = BaseGroupMember & {
  // 群成员ID
  userId: EntityId
  // 群聊ID
  groupId: EntityId
  // 是否在线
  onlineStatus?: boolean
}

/**
 * 群公告
 */
export type GroupAnnouncement = {
  id?: number
  publisherUserId: EntityId
  content: string
  translateContent: string
  // 是否置顶
  isShow: boolean
  // 是否已读
  isRead?: boolean
}

/**
 * 群聊 entity
 * sqlite
 */
export type IGroupChat = Entity<{
  name: string
  avatar: string
  status: GroupStatus
  memberCount: number
  // 当前登录用户在群内的权限
  currentUserRole: GroupRole
  doNotDisturbed?: boolean
  stickToToped?: boolean
  announcement?: Partial<GroupAnnouncement>
  // 用于判断是否需要展示禁言输入框
  groupMuted?: boolean
  // 禁言结束时间
  remainingTime?: number
  userInGroup?: boolean
  disbandedFromGroup?: boolean
  removedFromGroup?: boolean
  isPrivateChat?: boolean
  // 群邀请确认
  isNeedVerify?: boolean
  // 群关闭音视频
  isNetCall?: boolean
  // 新成员可查看历史记录
  isShowHistory?: number | boolean
  // 关闭群提示
  isMessageInform?: number | boolean
  // 后台群提示开关，1：开启 0：关闭群通知
  groupInformStatus: number
  // 是否展示群二维码 0:否 1:是
  isShowQrCode: number
  // 关闭搜索用户 0:否 1:是
  closeSearchUser: number
  // 是否展示群活跃等级 0:否 1:是
  isActiveEnabled: GROUP_SWITCH_ENUM
}>

/**
 * 群聊 entity
 * 没有群成员
 */
export type IGroup = IGroupChat & {
  // 客户端本地属性，记录全部群成员更新时间，
  lastUpdateGroupMemberTime?: number
  // 客户端本地属性，记录大群获取群成员loading
  loadingGroupMember?: boolean
}

/**
 * 群聊 entity
 * 会话类型 没有群成员
 */
export type IGroupType = IGroup & { type?: CONVERSATION_TYPE }

/**
 * 群聊 entity
 * 带有群成员
 */
export type Group = IGroup & {
  members: Record<EntityId, GroupMember>
  // groupMembers?: Record<EntityId, GroupMember> // 群详情中携带的成员，人数较少
  type?: string
}

// 群组群公告详情弹窗
export type GroupAnnouncementPopup = EntityPopup<Group>

/**
 * 群通知状态
 */
//0：初始化 1：申请 2：通过 3：过期 4:已进群 5.拒绝

export type GroupNotificationsStatus =
  | "ACCEPTED" // 已接受邀请
  | "EXPIRED" // 邀请已过期
  | "SENT" // 已发送邀请（发出，未过期）
  | "PENDING" // 等待确认中（收到，未过期）
  | "REJECT" //拒绝

/**
 * 群通知列表数据 entity
 */
// export type GroupNotifications = Entity<{
//   fromId: EntityId
//   toId: EntityId
//   expiredAt: number
//   accepted: number
//   groupId: string
//   memreqUuid: string
// }>

export type GroupNotifications = GroupNotificationsReqListResponseItem

/**
 * 群通未读 Message
 */
export type GroupNotificationsUnReadMessage = {
  unReadCount: number
  messageId: EntityId
}

/**
 * 群组禁言枚举。
 * @enum {number}
 */
export enum GroupMuted {
  /**
   * 禁言所有成员。
   */
  MUTE_ALL_MEMBERS = -2,

  /**
   * 永久禁言。
   */
  PERMANENT_MUTE = -1,
}
