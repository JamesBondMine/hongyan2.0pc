import { Message } from "~/entities"
import type { CONVERSATION_TYPE } from "~/proto"
import { DialogType } from "~/services/java/biz-sdk/DialogServie"
import type { TranslationConfig } from "~/services/java/biz-sdk/TranslateService"
import type { Entity, EntityId } from "~/utils"

/**
 * 会话 entity
 */

export interface Links {
  ownerUId?: string
  tagIcon?: string
  tagId?: string
  tagName?: string
  tagUrl?: string
}

export type Conversation = Entity<{
  dialogType: DialogType
  // 会话显示的头像
  avatar: string
  // 会话昵称
  name: string
  // 会话类型
  type: CONVERSATION_TYPE
  // 目标 ID（好友用户 ID 或群组 ID）
  targetId: EntityId
  // 最后一条消息 ID
  latestMessageId?: EntityId
  // 最后一条消息的时间
  latestMessageTimestamp?: number
  // 会话置顶时间
  pinnedTime?: number
  // 消息未读数
  unreadCount?: number
  // 会话关联的最新一条消息
  message?: Message
  // 会话备注 目前只有单聊会有
  remarks?: string
  // 会话引用消息 Id
  // quotedId?: EntityId
  links?: Links[]
  // 免打扰
  doNotDisturbed?: boolean
  readTag?: number // 0:正常，1:标记未读
  drafts?: string //草稿
  // 清除未读数本地记录时间
  // clearUnReadTime?: number
}>

export type ConversationTranslate = TranslationConfig & {
  conversationId: EntityId
  translationStatus: boolean
  id?: EntityId
}

export type ChangeConversationTranslateChanelANDLanguage = (chanel: string, language: string) => void

export type Customlinks = Entity<{
  id: EntityId
  links: Links[]
}>

/**
 * 根据会话类型和目标 ID 构建会话 ID
 *
 * @param type 会话类型
 * @param targetId 目标 ID
 * @returns 会话 ID
 */
export const buildConversationId = (type: CONVERSATION_TYPE, targetId: EntityId) => `${type}-${targetId}`

/**
 * 解析会话 ID 并返回会话类型和目标 ID
 *
 * @param conversationId 会话 ID（或消息队列 ID）
 * @returns 会话类型和目标 ID
 */
export const parseConversationId = (conversationId: EntityId) =>
  String(conversationId).split("-", 2) as [CONVERSATION_TYPE, string]

// 从桌面端生成的消息id中解析出ConversationId
export const parseConversationIdFromACKMessageId = (messageId: EntityId) => {
  const [type, targetId] = String(messageId).split("-", 2)

  return `${type}-${targetId}`
}

export enum SendFileType {
  MEDIA = "media",
  NORMAL_FILE = "norma_file",
}
