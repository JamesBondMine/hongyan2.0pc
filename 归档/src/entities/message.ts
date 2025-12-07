import { GroupMember, GroupRole } from "~/entities/group"
import type {
  AtMessageObject,
  CardMessageObject,
  CONVERSATION_TYPE,
  FileMessageObject,
  GroupNotificationsObject,
  ImageMessageObject,
  LocationMessageObject,
  MessageObject,
  RedPacketMessageObj,
  SystemNotificationsObject,
  TextMessageObject,
  VideoMessageObject,
  VoiceMessageObject,
} from "~/proto"
import { GameStickersMessageObj, NetCallMessageObj } from "~/proto"
import type { MESSAGE_STATUS } from "~/services/java/biz-sdk/MessageService"
import type { Entity, EntityId } from "~/utils"

import type { EntityPopup } from "./popup"

/**
 * 消息发送方向
 */
export enum MessageDirectionType {
  INCOMING = "INCOMING",
  OUTGOING = "OUTGOING",
}

/**
 * 消息状态
 */
export type MessageStatus =
  | "SENDING" // 发送中
  | MessageSendFailedReason
  | number // 已读百分比，0 - 100

export enum MessageSendFailedReason {
  NetWorkFailure = -3, // 网络失败
  NotFriendFailure = -2, // 不是好友
  BlockListFailure = -4, // 黑名单
  AccountCancellationsFailure = -10, // 账号注销
}

/**
 * 已读状态
 */
export type ReadStatus = {
  // 已读人数
  read: number
  // 总人数
  total: number
}

export type CommonMessageType = {
  // 目标 ID
  targetId: EntityId
  // 会话 ID
  conversationId: EntityId
  // 发送方用户 ID
  fromUserId: EntityId
  // 时间戳
  timestamp: number
  // 引用消息 ID
  referenceId?: EntityId
  // 已读状态
  readStatus?: ReadStatus
  // 对方发的消息是否已读
  inComingRead?: boolean
  // 当前消息的状态
  recallStatus?: MESSAGE_STATUS
  // 当前消息所在的会话的会话类型
  conversationType?: CONVERSATION_TYPE
  // 当前消息发送时对方是否在用户的黑名单中
  blockListOnTime?: boolean
  //发送失败消息类型
  messageFailed?: MessageStatus
  // 被本人拉黑的消息
  isIBlockMessage?: boolean
  // 此条消息发送人名称
  senderName?: string
  // 此条消息发送人头像
  senderAvatar?: string
  notification?: boolean
  // 后端对每条消息设置对唯一id
  ackMsgId?: EntityId
  // user 此消息发送者的用户信息，从群成员中获取
  senderGroupMemberInfo?: GroupMember
  // 当前用户在群成员的角色，根据当前用户角色将此消息控制
  currentUserInGroupMemberRole?: GroupRole
  // 若次消息为游戏表情，则标记此表情，动画已经完成 true 为完成，结束
  gameStickersAnimationOver?: boolean
  // 发送人名称
  nick?: string
  // 自定义字段-消息的初始发送人，用于转发识别
  originFromUserId?: EntityId
}
/**
 * 消息 entity
 */

export type Message = Entity<MessageObject & CommonMessageType>

export type TranslateMessage = {
  messageId: EntityId
  translateContent: string
  errorStatus: boolean
  showStatus: boolean
  // 是否为自动翻译
  isAutomaticTranslation?: boolean
  loading?: boolean
  isDelete?: boolean
  id?: undefined // indexedDB id为必须值
}

export type TranslateMessageMap = Record<EntityId, TranslateMessage>

export type TextMessage = Entity<TextMessageObject & CommonMessageType>
export type AtMessage = Entity<AtMessageObject & CommonMessageType>
// 游戏表情 消息类型
export type GameStickersMessage = Entity<GameStickersMessageObj & CommonMessageType>

// 红包消息
export type RedPacketMessage = Entity<RedPacketMessageObj & CommonMessageType>

export type BufferType = Buffer
/**
 * 文件类型 entity
 */
export type FileMessageType = Entity<FileMessageObject & CommonMessageType>

/**
 * 音频类型 entity
 */
export type VoiceMessageType = Entity<VoiceMessageObject & CommonMessageType>

export type ZegoVoiceMessageType = Entity<NetCallMessageObj & CommonMessageType>

/**
 * 系统通知 entity
 */
export type SystemNotificationsType = Entity<SystemNotificationsObject & CommonMessageType>

/**
 * 群公告 entity
 */
export type GroupNotificationsType = Entity<GroupNotificationsObject & CommonMessageType>

/**
 * 基础消息属性
 */
export type MessageBase = Omit<Message, keyof MessageObject>

/**
 * 消息弹窗
 */
export type MessagePopup = EntityPopup<Message>

/**
 * MessageLoader返回值类型
 */
export type MessageLoaderReturnType = {
  newPosition: number //最新消息位置
  scrollable: boolean //是否需要滚动到此位置
}

export type AtMessageRecordTypeItem = { uId: string; uNick: string }

export type CardMessageType = Entity<CardMessageObject & CommonMessageType>

/**
 * 视频消息类型 entity
 */
export type VideoMessageType = Entity<VideoMessageObject & CommonMessageType>

/**
 * 图片消息类型 entity
 */
export type ImageMessageType = Entity<ImageMessageObject & CommonMessageType>

/**
 * 位置消息类型 entity
 */
export type LocationMessageType = Entity<LocationMessageObject & CommonMessageType>
/**
 * 草稿消息类型 entity
 */
export type Draftmessage = {
  id: EntityId
  message: string
}
/**
 * 群组会话最后一条消息类型 entity
 */
export type Timemessage = {
  id: EntityId
  time: number
}
