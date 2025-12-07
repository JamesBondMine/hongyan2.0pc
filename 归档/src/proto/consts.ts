import { Member } from "~/components"
import { Group, User } from "~/entities"
import { EntityId } from "~/utils"

import { ChatType, IMChatMessage_MessageType, IMServerMessage_ServerMsgType } from "./im_message"
import type { MessageType } from "./types"

/**
 * 将消息类型映射为服务器消息类型
 */
export const MESSAGE_TYPE_MAPPING: Record<
  Exclude<MessageType, "NOTIFICATION" | "NULL">,
  IMChatMessage_MessageType | IMServerMessage_ServerMsgType
> = {
  TEXT: IMChatMessage_MessageType.TextMessage,
  AT_TO_TEXT: IMChatMessage_MessageType.TextMessage,
  IMAGE: IMChatMessage_MessageType.ImageMessage,
  VIDEO: IMChatMessage_MessageType.VideoMessage,
  LOCATION: IMChatMessage_MessageType.GEOMessage,
  FILE: IMChatMessage_MessageType.FileMessage,
  CARD: IMChatMessage_MessageType.CardMessage,
  RECALL: IMChatMessage_MessageType.BackMessage,
  DELETE: IMChatMessage_MessageType.DelMessage,
  AT: IMChatMessage_MessageType.AtMessage,
  SRICKERS: IMChatMessage_MessageType.StickersMessage,
  CUSTOM: IMChatMessage_MessageType.CustomMessage,
  VOICE: IMChatMessage_MessageType.VoiceMessage,
  GROUP_NOTIFICATION: IMChatMessage_MessageType.GroupNotice,
  FORWARD: IMChatMessage_MessageType.ForwardMessage,
  NET_CALL: IMChatMessage_MessageType.NetCallMessage,
  SYSTEM_NOTIFICATIONS: IMChatMessage_MessageType.SystemMessage,
  GAME_STICKERS: IMChatMessage_MessageType.GameStickersMessage,
  GROUP_MESSAGE_CLEAR_TIME: IMChatMessage_MessageType.DelMessage,
  RED_PACKET: IMChatMessage_MessageType.RedPacketMessage,
  PAYMENT_NOTICE: IMServerMessage_ServerMsgType.PaymentNoticeMessage,
}

export const TYPE_MESSAGE_MAPPING: Record<number, Exclude<MessageType, "NULL">> = {
  [IMChatMessage_MessageType.TextMessage]: "TEXT", // 0
  [IMChatMessage_MessageType.ImageMessage]: "IMAGE", // 1
  [IMChatMessage_MessageType.VideoMessage]: "VIDEO", // 2
  [IMChatMessage_MessageType.VoiceMessage]: "VOICE", // 4
  [IMChatMessage_MessageType.GEOMessage]: "LOCATION", //3
  [IMChatMessage_MessageType.FileMessage]: "FILE", //5
  [IMChatMessage_MessageType.CardMessage]: "CARD", //6
  [IMChatMessage_MessageType.BackMessage]: "RECALL", // 8
  [IMChatMessage_MessageType.DelMessage]: "DELETE", // 9
  [IMChatMessage_MessageType.BilateralDel]: "DELETE", // 15
  [IMChatMessage_MessageType.AtMessage]: "AT", // 10
  [IMChatMessage_MessageType.StickersMessage]: "SRICKERS", // 12
  [IMChatMessage_MessageType.GroupNotice]: "GROUP_NOTIFICATION", // 16
  [IMChatMessage_MessageType.ForwardMessage]: "FORWARD", // 18
  [IMChatMessage_MessageType.SystemMessage]: "SYSTEM_NOTIFICATIONS", // 19
  [IMChatMessage_MessageType.NetCallMessage]: "NET_CALL", // 18
  [IMChatMessage_MessageType.GameStickersMessage]: "GAME_STICKERS", // 21
  [IMChatMessage_MessageType.RedPacketMessage]: "RED_PACKET", // 22 红包消息
  [IMServerMessage_ServerMsgType.PaymentNoticeMessage]: "PAYMENT_NOTICE", // 513 支付通知消息
}

/**
 * 将会话类型映射为服务器聊天类型
 */
export const CONVERSATION_TYPE_MAPPING: Record<CONVERSATION_TYPE, ChatType> = {
  FRIEND: ChatType.SingleChat, // 0
  GROUP: ChatType.GroupChat, // 1
}

/**
 * 会话类型 enum
 */
export enum CONVERSATION_TYPE {
  FRIEND = "FRIEND",
  GROUP = "GROUP",
}

export type SelectMember = Member & { type?: CONVERSATION_TYPE }

export type SelectUserGroupItem = Partial<User | Group | Member> & {
  targetId?: EntityId
  type?: CONVERSATION_TYPE
  name?: string
}

/**
 * 根据服务器聊天类型查询对应的会话类型
 */
export const CONVERSATION_TYPE_LOOKUP: Partial<Record<ChatType, CONVERSATION_TYPE>> = {
  [ChatType.SingleChat]: CONVERSATION_TYPE.FRIEND,
  [ChatType.GroupChat]: CONVERSATION_TYPE.GROUP,
  [ChatType.SystemNotice]: CONVERSATION_TYPE.FRIEND,
}

/**
 * 默认消息位置索引
 */
export const DEFAULT_MESSAGE_POSITION_INDEX = -1

export const DEFAULT_MESSAGE_PAGE_SIZE = 10
