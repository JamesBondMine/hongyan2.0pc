import FileAssistantIcon from "~/App/Panel/assets/icon-file-assistant-circle.svg"
import GroupsNotificationsIcon from "~/App/Panel/assets/icon-group-notifications.svg"
import GroupSendingAvatar from "~/components/assets/group-sending-avatar.svg"
import { EntityId } from "~/utils"

import PaymentNoticeIcon from "./assets/icon-payment-notice.svg"
import SystemAnnouncementIcon from "./assets/icon-system-announcement.svg"

// 群操作开关枚举类型
export enum GROUP_SWITCH_ENUM {
  CLOSE = 0,
  OPEN = 1,
}

export enum GROUP_PRIVATE_ENUM {
  CLOSE = 0,
  OPEN = 1,
}

export enum GROUP_INVITATION_ENUM {
  CLOSE = 0,
  OPEN = 1,
}

/*
 showType=1 表示 隐私协议
 showType=2 表示 服务协议
 */
export enum AGREEDPOLICY {
  SERVER = 1,
  PRIVACY = 2,
}

/*
 lan=1 表示 加载内容为简体中文
 lan=2 表示 加载内容为繁体中文
 lan=3 表示 加载内容为英文
 */
export enum LAN {
  zhCN = 1,
  zhTW = 2,
  enUS = 3,
}

// 系统默认好友id
export const DEFAULT_FRIEND_ID = {
  SYSTEM_ANOUNCEMENT: "100000", // 系统公告
  MASS_MAILING_ASSISTANT: "100001", // 群发助手
  FILE_ASSISTANT: "100002", // 文件助手
  GROUP_ASSISTANT: "100008", // 群助手
  PAYMENT_NOTICE: "100009", // 支付通知
}

// 系统默认好友id和头像地址映射关系
export const systemDefaultAvatars = {
  [DEFAULT_FRIEND_ID.SYSTEM_ANOUNCEMENT]: SystemAnnouncementIcon,
  [DEFAULT_FRIEND_ID.MASS_MAILING_ASSISTANT]: GroupSendingAvatar,
  [DEFAULT_FRIEND_ID.FILE_ASSISTANT]: FileAssistantIcon,
  [DEFAULT_FRIEND_ID.GROUP_ASSISTANT]: GroupsNotificationsIcon,
  [DEFAULT_FRIEND_ID.PAYMENT_NOTICE]: PaymentNoticeIcon,
}

// 根据默认好友的 ID 获取头像地址
export const getSystemDefaultAvatars = (friendId: EntityId) => systemDefaultAvatars[friendId]

// 创建一个 Set 来存储默认好友的 ID
const defaultFriendIds = new Set(Object.values(DEFAULT_FRIEND_ID))

// 判断是否是默认好友的函数
export const isDefaultFriend = (userId: EntityId) => defaultFriendIds.has(String(userId))

// 创建群 邀请成员的数量限制 类型
export const GROUP_USER_LIST_NUM = {
  create: {
    // 创建
    type: "create",
    num: 200,
  },
  other: {
    // 其他
    type: "other",
    num: 500,
  },
}

// 选择人员 群组 的来源类型
export const USER_SELECTION_FORM_TYPE = {
  // 群发助手
  mass_sender: 1,
  // 分组选择
  user_group: 2,
  // 创建群聊
  create_group: 3,
}

// 群成员在线状态更新时间 30 s 单位：ms
export const REFRESH_ONLINE_MEMBERS = 30 * 1000

// 群成员活跃积分增量时间间隔默认值 12 小时 单位：s
export const MEMBER_ACTIVE_INTERVAL = 12 * 60 * 60
