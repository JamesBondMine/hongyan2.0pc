import { DEFAULT_FRIEND_ID } from "~/constant"
import { buildConversationId, Conversation, Message } from "~/entities"
import { CONVERSATION_TYPE } from "~/proto"
import { DialogType } from "~/services/java/biz-sdk/DialogServie"
import { session } from "~/session"
import {
  addConversation,
  conversationModule,
  getConversationDBById,
  getCurrentConversationId,
  saveConversation,
  updateConversationDB,
} from "~/StateManager"
import { isNotDeleteOrRecall, MessageType } from "~/utils/messages"

// 更新本地会话数据
export async function updateOneConversation(conversation: { id: string } & Partial<Conversation>) {
  if (!window.__ELECTRON_CONTEXT_DB_BRIDGE__) return false

  try {
    const res = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.upsertOneConversation(conversation)

    return res.success
  } catch (e) {
    console.log(e)

    return false
  }
}

// 设置最后一条消息的函数
export function setConversationLatestMessage(message: Message, isNewMessage = true) {
  const { conversationId: id, id: latestMessageId, timestamp: latestMessageTimestamp, fromUserId } = message
  const newMessage = message as Message
  let unreadCount = fromUserId !== session.userId ? (isNotDeleteOrRecall(newMessage) ? 1 : -1) : 0

  // 加好友时，招呼信息为空，要求会话不能新增未读数
  if ((message.type === MessageType.TEXT && !message.body.content) || !isNewMessage) {
    unreadCount = 0
  }

  const properties: Partial<Conversation> = {
    latestMessageTimestamp,
    latestMessageId,
    unreadCount: 0,
  }

  const currentConversationId = getCurrentConversationId()

  // 要求，当前会话不应该增加未读数
  if (id !== currentConversationId) {
    properties.unreadCount = unreadCount
  }

  // 在设置会话最后一条消息时,properties.unreadCount  === 0 则不更新未读数
  if (properties.unreadCount === 0) {
    delete properties.unreadCount
  }

  console.log("[UnreadDebug:setLatest]", {
    conversationId: id,
    latestMessageId,
    isNewMessage,
    fromUserId,
    unreadCount,
    currentConversationId,
    properties,
  })

  updateConversationDB(id, properties, isNewMessage)
}

// 创建会话
function createConversation({ id, targetId, type, ...rest }: Partial<Conversation>) {
  return {
    id,
    targetId,
    type,
    pinnedTime: 0,
    latestMessageTimestamp: Date.now(),
    ...rest,
  }
}

// 手动创建支付通知
export async function createPaymentNoticeConversation({ latestMessageTimestamp }: { latestMessageTimestamp: number }) {
  if (!session.isShowWallet) return false

  const targetId = DEFAULT_FRIEND_ID.PAYMENT_NOTICE
  const conversationId = buildConversationId(CONVERSATION_TYPE.FRIEND, targetId)

  try {
    const res = await getConversationDBById(conversationId)

    if (!res) {
      const conversation = createConversation({
        id: conversationId,
        targetId: targetId,
        type: CONVERSATION_TYPE.FRIEND,
        dialogType: DialogType.PAYMENT_NOTICE,
        name: "支付通知",
        avatar: "",
        latestMessageTimestamp,
      }) as Conversation
      // 写入本地数据库
      await saveConversation([conversation])
      // 更新状态树
      conversationModule.dispatch(addConversation(conversation))
    }

    return true
  } catch (e) {
    return false
  }
}

export function makeConversationKey(type?: string, targetId?: string | number) {
  const t = (type ?? "").toUpperCase().trim()
  const id = targetId == null ? "" : String(targetId).trim()

  if (!t) return id

  if (!id) return t

  const hasPrefix = new RegExp(`^${t}-`, "i").test(id)

  return hasPrefix ? id : `${t}-${id}`
}
