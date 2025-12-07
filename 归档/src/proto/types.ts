import { GroupNotificationsUnReadMessage, GroupStatus } from "~/entities"
import { MultiUploadCompleteResponse } from "~/services/java/biz-sdk/FileService"
import type { EntityId } from "~/utils"

import { GroupPrivate } from "./dispatchServerMessageEvents"
import {
  CustomMessage,
  ForwardMessage,
  GameStickersMessage,
  GroupInfo,
  IMChatMessageToACK,
  NetCallMessage,
  PaymentNoticeMessage,
  RedPacketMessage,
  ScheduleDeleteMessage,
} from "./im_message"

/**
 * 接收消息响应载荷
 */
export type ReceiveMessageResponseObject = Omit<IMChatMessageToACK, "msgId">

/**
 * 文本消息对象
 */
export type TextMessageObject = {
  type: "TEXT"
  body: {
    // 文本内容
    content: string
    translate?: string
    ext?: string
    atInfo?: { uNick: string }[]
  }
}

/**
 * 图片消息对象
 */
export type ImageMessageObject = {
  type: "IMAGE"
  body: {
    name: string
    path: string
    iImg: string
    size: number
    width: number
    height: number
    thumbnailPath: string
    duration?: string
    localPath?: string
  }
}

/**
 * 位置消息对象
 */
export type LocationMessageObject = {
  type: "LOCATION"
  body: {
    details: string
    lat: string
    lng: string
    name: string
    cImg: string
    cWidth: number
    cHeight: number
    ext: string
  }
}
/**
 * 视频消息对象
 */
export type VideoMessageObject = {
  type: "VIDEO"
  body: {
    name: string
    path: string
    thumbnailPath: string
    duration: number
    length: number
    width: number
    height: number
    cImg: string
    localPath?: string
  }
}

export type VoiceMessageObject = {
  type: "VOICE"
  body: {
    length: number
    name: string
  }
}

/**
 * 撤回消息对象
 */
export type RecallMessageObject = {
  type: "RECALL"
  body: {
    // 被撤回的消息 ID
    messageId: EntityId
    ext?: string
    informUid?: string[]
    // 后台开启系统通知开关，默认0 0 正常开启逻辑 1 isMessageInform关闭 2 groupStatus关闭逻辑
    informSwitch?: number
  }
}

/**
 * 删除消息对象
 */
export type DeleteMessageObject = {
  type: "DELETE"
  body: {
    // 被撤回的消息 ID
    messageId: EntityId
  }
}

/**
 * At 消息对象
 */
export type AtMessageObject = {
  type: "AT" | "AT_TO_TEXT"
  body: TextMessageObject["body"] & {
    atRecord: Record<string, string>
  }
}

/**
 * 表情包消息对象 消息对象
 */
export type StickersMessageObject = {
  type: "SRICKERS"
  body: {
    name: string
    path: string
    thumbImg: string
    duration: number
    width: number
    height: number
    img: string
    id: string
    size: number
    oneofKind: "stickersMessage"
    is_stickers_set?: boolean
    isStickersSet?: boolean
  }
}

/**
 * 空消息对象类型（被撤回或删除）
 */
export type NullMessageType = (RecallMessageObject | DeleteMessageObject)["type"]

/**
 * 通知消息对象
 */
export type NotificationMessageObject = {
  type: "NOTIFICATION"
  body:
    | {
        type: "FRIEND"
        event: FriendEvent
      }
    | {
        type: "GROUP"
        event: GroupEvent
      }
}

export type FileMessageObject = {
  type: "FILE"
  body: MultiUploadCompleteResponse
}

export type CardMessageObject = {
  type: "CARD"
  body: {
    ext: string
    headPicUrl: string
    name: string
    nickName: string
    url: string
    userId: string
    userName: string
  }
}

/**
 * 空消息对象
 */
export type NullMessageObject = {
  type: "NULL"
  body: {
    type: NullMessageType
  }
}

/**
 * 自定义事件
 */
export type CustomMessageObject = {
  type: "CUSTOM"
  body: CustomMessage
}

// 群公告通知对象
export type GroupNotificationsObject = {
  type: "GROUP_NOTIFICATION"
  body: {
    type: "GROUP"
    event: {
      type: "GROUP_EDIT_ANNOUNCEMENT"
      event: {
        announcement: string
        noticeId: string
        announcementTranslate: string
      }
    }
  }
}

// 转发消息对象
export type ForwardMessageObject = {
  type: "FORWARD"
  body: ForwardMessage
}

// 系统通知对象
export type SystemNotificationsObject = {
  type: "SYSTEM_NOTIFICATIONS"
  body: {
    title: string
    notice: string
    images: string
  }
}

export type NetCallMessageObj = {
  type: "NET_CALL"
  body: NetCallMessage
}

export type GameStickersMessageObj = {
  type: "GAME_STICKERS"
  body: GameStickersMessage
}

export type MessageClearTimeObj = {
  type: "GROUP_MESSAGE_CLEAR_TIME"
  body: ScheduleDeleteMessage
}

export type RedPacketMessageObj = {
  type: "RED_PACKET"
  body: RedPacketMessage
}

export type PaymentNoticeMessageObj = {
  type: "PAYMENT_NOTICE"
  body: PaymentNoticeMessage
}

export enum NetCallStatus {
  WAITING_TO_CONNECT = 1, // 待接通
  CANCELED = 2, // 取消
  TIMEOUT_NO_REPLY = 3, //超时未应答
  REJECT = 4, // 拒绝
  HANGUP = 5, //挂断
  ACCEPT = 6, // 接受
  DROPPED_CALL = 7, // 通话中断
  OTHER_DEVICES = 8, // 其他设备已接听
  INVITATION_JOIN = 9, // 邀请加入
  PROACTIVE_JOINING = 10, // 主动加入
  END = 11, // 结束
}

/**
 * 消息对象
 */
export type MessageObject =
  | TextMessageObject // 0
  | ImageMessageObject // 1
  | VideoMessageObject // 2
  | RecallMessageObject // 8
  | DeleteMessageObject // 9 / 15
  | AtMessageObject // 10
  | StickersMessageObject // 12
  | CardMessageObject // 6
  | FileMessageObject
  | NotificationMessageObject
  | NullMessageObject
  | CustomMessageObject
  | VoiceMessageObject
  | LocationMessageObject
  | GroupNotificationsObject // 16
  | ForwardMessageObject
  | SystemNotificationsObject // 19
  // | ForwardMessageObj
  | NetCallMessageObj
  | GameStickersMessageObj
  | MessageClearTimeObj
  | RedPacketMessageObj
  | PaymentNoticeMessageObj

/**
 * 单聊事件
 */
export type FriendEvent = MessageClearTimeEvent

/**
 * 群组事件类型为 N，事件详情为 T 的群组事件
 */
export type GroupEventType<N extends string, T = Record<string, unknown>> = {
  type: `GROUP_${N}`
  event: { groupId: EntityId } & T
  sendTime?: number
}

export type FriendEventType<N extends string, T = Record<string, unknown>> = {
  type: `FRIEND_${N}`
  event: { userId: EntityId } & T
  sendTime?: number
}

/**
 * 同步群聊事件
 */
export type SyncGroupEvent = GroupEventType<"SYNC">

/**
 * 用户邀请用户批量入群事件
 */
export type InviteGroupEvent = GroupEventType<
  "INVITE",
  {
    // 操作者用户 ID
    operatorId: EntityId
    // 被邀请用户 ID 列表
    memberIds: EntityId[]
    gName?: string
    gHeader?: string
    groupInfo?: GroupInfo
    nick?: string
    type?: string
    gid?: string
    toId?: EntityId
    informSwitch?: number
    informUid?: string[]
    isGroupQrCode?: boolean
    isSilence?: boolean
  }
>
export type DelMsgEvent = GroupEventType<
  "DEL_MSG",
  {
    groupId: string
  }
>

/**
 * 用户加入群聊事件
 */
export type JoinGroupEvent = GroupEventType<
  "JOIN",
  {
    // 加入群聊用户 ID
    memberId: EntityId
  }
>

/**
 * 用户退出群聊事件
 */
export type LeaveGroupEvent = GroupEventType<
  "LEAVE",
  {
    // 退出群聊用户 ID
    memberId: EntityId
    informSwitch?: number
    informUid?: string[]
  }
>

/**
 * 管理员移除群成员事件
 */
export type RemoveMemberGroupEvent = GroupEventType<
  "REMOVE_MEMBER",
  {
    // 被移除群成员用户 ID
    memberId: EntityId
    // 操作者用户 ID
    operatorId: EntityId
    msgDel: boolean
    informSwitch?: number
    informUid?: string[]
  }
>

/**
 * 群主解散群组事件
 */
export type DissolveGroupEvent = GroupEventType<
  "DISSOLVE",
  {
    // 解散群组操作者 ID
    operatorId: EntityId
  }
>

/**
 * 群主转移群主事件
 */
export type TransferOwnerGroupEvent = GroupEventType<
  "TRANSFER_OWNER",
  {
    // 新群主用户 ID
    memberId: EntityId
    // 操作者用户 ID
    operatorId: EntityId
    // 是否开启“关闭群提示”
    informSwitch?: number
    // 消息可见人ID
    informUid?: string[]
  }
>

/**
 * 管理员开启或关闭群禁言事件
 */
export type MuteGroupEvent = GroupEventType<
  "MUTE",
  {
    isAdmin?: boolean // 是否为管理员操作
    nickname?: string // 昵称
    // 操作者用户 ID
    operatorId: EntityId
    // 是否开启禁言（是的话为开启禁言，否的话为关闭禁言）
    muted: boolean
  }
>
/**
 * 管理员开启或关闭群邀请事件
 */
export type InvitationGroupEvent = GroupEventType<
  "INVITATION",
  {
    // 操作者用户 ID
    operatorId: EntityId
    // 是否开启群邀请（是的话为开启邀请，否的话为关闭邀请）
    muted: boolean
  }
>

/**
 * 管理员开启或关闭群关闭音视频事件
 */
export type GroupTurnOffAudioAndVideo = GroupEventType<
  "TURNOFFAUDIOANDVIDEO",
  {
    // 操作者用户 ID
    operatorId: EntityId
    // 是否开启群关闭音视频（是的话为开启邀请，否的话为关闭邀请）
    muted: boolean
  }
>
/**
 *  后台管理锁定或解锁群组消息
 */
export type BannedGroupEvent = GroupEventType<
  "BANNED",
  {
    // 操作者用户 ID
    operatorId: EntityId
    // 锁定/解锁群组消息
    status: GroupStatus
  }
>

export type UpdateSensitiveEvent = GroupEventType<"UPDATE_SENSITIVE">

/**
 * 管理员开启或关闭群成员禁言事件
 */
export type MuteMemberGroupEvent = GroupEventType<
  "MUTE_MEMBER",
  {
    // 被开启或关闭禁言用户 ID
    memberId: EntityId
    // 操作者用户 ID
    operatorId: EntityId
    // 禁言时长（永久禁言或关闭禁言时为 -1）
    duration: number
    // 是否开启禁言（是的话为开启禁言，否的话为关闭禁言）
    muted: boolean
  }
>

/**
 * 管理员编辑群公告事件
 */
export type EditAnnouncementGroupEvent = GroupEventType<
  "EDIT_ANNOUNCEMENT",
  {
    // 操作者用户 ID
    operatorId: EntityId
    // 新的群公告（为空时清除群公告）
    // 公告内容
    announcement: string
    // 翻译内容
    announcementTranslate: string
    // 是否发送消息
    isSendMsg: number
    // 是否置顶
    isTop: number
    // 公告 ID
    id: number
  }
>

/**
 * 管理员修改群名称事件
 */
export type EditNameGroupEvent = GroupEventType<
  "EDIT_NAME",
  {
    // 操作者用户 ID
    operatorId: EntityId
    // 新的群名
    name: string
  }
>

/**
 * 管理员修改群头像事件
 */
export type EditAvatarGroupEvent = GroupEventType<
  "EDIT_AVATAR",
  {
    // 操作者用户 ID
    operatorId: EntityId
    avatar: string
  }
>

/**
 * 群主设置或移除管理员事件
 */
export type EditOperatorsGroupEvent = GroupEventType<
  "EDIT_OPERATORS",
  {
    memberIds: EntityId[]
    // 操作者用户 ID
    operatorId: EntityId
    // 是否为添加操作（是的话为添加操作，否的话为移除操作）
    added: boolean
    informSwitch?: number
    informUid?: string[]
  }
>

/**
 * 群聊聊天错误事件
 */
export type ChatErrorGroupEvent = GroupEventType<
  "CHAT_ERROR",
  {
    // 事件类型（"REMOVED" 为用户被移除后在群内发送消息、"DISSOLVED" 为用户在已解散的群内发送消息、"GROUP_MUTED" 为用户在开启群禁言的群内发送消息）
    type: "REMOVED" | "DISSOLVED" | "GROUP_MUTED"
  }
>

/**
 * 群聊邀请错误事件——单项删除
 */
export type InviteErrorGroupEvent = GroupEventType<
  "INVITE_ERROR" | "INVITE_BLACK_ERROR",
  {
    // 邀请的用户 ID
    userId: EntityId
    // 被邀请的用户 ID
    targetUserId: EntityId
    targetUserNickName: string
  }
>
/**
 * 群聊邀请错误事件——单项拉黑
 */
export type InviteErrorGroupBLACKEvent = GroupEventType<
  "INVITE_BLACK_ERROR",
  {
    // 邀请的用户 ID
    userId: EntityId
    // 被邀请的用户 ID
    targetUserId: EntityId
    targetUserNickName: string
  }
>

/**
 * 关闭/开启或关闭群成员查看历史
 */
export type InviteGroupShowEvent = GroupEventType<
  "IS_SHOW_HISTORY_MESSAGE",
  {
    // 操作人 ID
    userId: EntityId
    targetUserNickName: string
    status: number
  }
>

/**
 * 管理员移除群公告事件
 */
export type DeleteAnnouncementGroupEvent = GroupEventType<
  "DELETE_ANNOUNCEMENT",
  {
    operatorId: EntityId
  }
>

/**
 * 管理员移除群公告事件
 */
export type GroupNotificationsUnReadMessageEvent = GroupEventType<
  "NOTIFICATIONS_UNREAD_MESSAGE",
  GroupNotificationsUnReadMessage
>

/**
 * 管理员设置消息删除时间
 */
export type MessageClearTimeEvent =
  | GroupEventType<"MESSAGE_CLEAR_TIME", ScheduleDeleteMessage>
  | FriendEventType<"MESSAGE_CLEAR_TIME", ScheduleDeleteMessage>

/**
 * 群私密
 */
export type GroupPrivateEvent = GroupEventType<"PRIVATE", GroupPrivate>

/**
 * 群聊事件
 */
export type GroupEvent =
  | SyncGroupEvent
  | InviteGroupEvent
  | JoinGroupEvent
  | LeaveGroupEvent
  | RemoveMemberGroupEvent
  | DissolveGroupEvent
  | TransferOwnerGroupEvent
  | MuteGroupEvent
  | MuteMemberGroupEvent
  | EditAnnouncementGroupEvent
  | EditNameGroupEvent
  | EditAvatarGroupEvent
  | EditOperatorsGroupEvent
  | ChatErrorGroupEvent
  | DeleteAnnouncementGroupEvent
  | InviteErrorGroupEvent
  | InvitationGroupEvent
  | BannedGroupEvent
  | UpdateSensitiveEvent
  | GroupTurnOffAudioAndVideo
  | GroupNotificationsUnReadMessageEvent
  | GroupPrivateEvent
  | MessageClearTimeEvent
  | InviteGroupShowEvent
  | DelMsgEvent

// 音视频身份
export enum CallRole {
  // 发起方
  initiator = "initiator",
  // 被叫方
  target = "target",
}

// 音视频 RTC 连接信息
export type RtcConnection = {
  // 连接地址
  endpoint: string
  // 房间
  room: string
  // 凭证
  token: string
}

// 音视频通话类型
export enum CallMode {
  // 音视频
  video = 0,
  // 仅音频
  audio = 1,
}

// 单聊音视频状态
export enum PhoneCallState {
  // 呼叫
  request = "request",
  // 响铃，等待接听
  waiting = "waiting",
  // 接听
  accept = "accept",
  // 开始通话
  confirm = "confirm",
  // 挂断
  discard = "discard",
}

// 单聊音视频挂断原因
export enum PhoneCallDiscardReason {
  // 正常挂断
  normal = "",
  // 通话中断, 服务器强制挂断
  disconnect = "disconnect",
  // 对方无应答, 客户端主叫方呼叫超时挂断
  missed = "missed",
  // 通话已取消, 主叫方取消通话
  cancel = "cancel",
  // 对方已拒绝
  refused = "refused",
  // 已在其他设备接听
  accept = "accept",
}

// 单聊音视频事件
export type PhoneCall = {
  mode: CallMode
  state: PhoneCallState
  hash: string
  from_id: EntityId
  to_id: EntityId
  connection: RtcConnection
  discard_reason: PhoneCallDiscardReason
  duration: number
}

// 群聊音视频所处阶段
export enum GroupCallStage {
  // 呼叫中
  calling = 0,
  // 通话已建立
  established = 1,
}

// 群聊音视频挂断原因
export enum GroupCallDiscardReason {
  // 正常挂断
  normal = "",
  // 拒绝接听
  refuse = "refuse",
  // 呼叫超时
  timeout = "timeout",
  // 其他设备已接听
  accept = "accept",
}

// 群聊音视频动作
export enum GroupCallAction {
  // 您有新的通话, args[0]=邀请者ID
  request = "request",
  // 邀请多人, args=[被邀请者ID]
  invite = "invite",
  // 接听或加入, args[0]=新成员ID
  join = "join",
  // 成员离开通话, args[0]=离开者ID
  leave = "leave",
  // 通话结束
  discard = "discard",
}

// 群聊音视频参与人状态
export enum GroupCallParticipantStatus {
  // 呼叫中
  calling = 0,
  // 已加入
  joined = 1,
  // 正在加入
  joining = 2,
  // 已离开
  leaved = 3,
}

// 群聊音视频参与人
export type GroupCallParticipant = { id: EntityId; status: GroupCallParticipantStatus }

// 群聊音视频事件
export type GroupCall = {
  mode: CallMode
  stage: GroupCallStage
  hash: string
  action: GroupCallAction
  args: EntityId[]
  // 所属群 ID
  chat_id: EntityId
  // 所有参与者 ID，包括房主和呼叫中的
  participants: GroupCallParticipant[]
  connection: RtcConnection
  reason: GroupCallDiscardReason
  duration: number
}

// 群通话信息动作
export enum ChatCallAction {
  // 发起新的通话 user_id:发起者ID
  new = "new",
  // 新成员加入 user_id:新成员ID
  join = "join",
  // 成员离开 user_id:离开者ID
  leave = "leave",
  // 通话结束,隐藏通话信息条 user_id:最后一个离开的人ID
  discard = "discard",
}

// 群通话信息
export type ChatCall = {
  // 所属群 ID
  chat_id: EntityId
  hash: string
  mode: CallMode
  // 通话成员 ID
  participants: EntityId[]
  action: ChatCallAction
  user_id: EntityId
}

/**
 * 自定义事件类型
 */
export type CustomEventType<N extends string, T = Record<string, unknown>> = {
  type: `CUSTOM_${N}`
  event: T
}

/**
 * 自定义事件，单聊音视频
 */
export type PhoneCallCustomEvent = CustomEventType<"PHONE_CALL", PhoneCall>

/**
 * 自定义事件，群聊音视频
 */
export type GroupCallCustomEvent = CustomEventType<"GROUP_CALL", GroupCall>

/**
 * 自定义事件，群通话信息
 */
export type ChatCallCustomEvent = CustomEventType<"CHAT_CALL", ChatCall>

/**
 * 自定义事件集合
 */
export type CustomEvent = PhoneCallCustomEvent | GroupCallCustomEvent | ChatCallCustomEvent

/**
 * 消息类型
 */
export type MessageType = MessageObject["type"]

/**
 * 服务器事件 handler
 *
 * @param payload 载荷
 */
export type ServerEventHandler<T = void> = (payload: T) => void
