import type { Conversation, Message, BufferType } from "~/entities"

/**
 * 撤回消息的函数
 *
 * @param conversation 消息所属的会话
 * @param message 消息
 */
export type RecallMessageFunction = (message: Message) => Promise<boolean>

/**
 * 删除消息的函数
 *
 * @param conversation 消息所属的会话
 * @param message 消息
 * @param biDirection 双向删除
 */
export type DeleteMessageFunction = (
  conversation: Conversation,
  message: Message,
  biDirection: boolean,
) => Promise<void>

/**
 * 清空消息的函数
 *
 * @param conversation 消息所属的会话
 */
export type ClearMessageFunction = (conversation: Conversation) => Promise<void>

/**
 * 已读消息的函数
 *
 * @param message 消息
 */
export type ReadMessageFunction = (message: Message) => Promise<void>

/**
 * 设置免打扰的函数
 *
 * @param conversation 会话详情
 * @param enabled 是否免打扰
 */
export type DoNotDisturbFunction = (conversation: Conversation, enabled: boolean) => Promise<void>

/**
 * 设置置顶的函数
 *
 * @param conversation 会话详情
 * @param enabled 是否置顶
 */
export type StickToTopFunction = (conversation: Conversation, enabled: boolean) => Promise<void>

/**
 * 设置消息转发函数
 *
 * @param conversation 会话详情
 */
export type MessageForwardFunction = (imChatMessageListBuffer: BufferType) => Promise<void>
