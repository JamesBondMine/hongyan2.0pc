import { t } from "i18next"

import { emojis } from "~/data"
import { buildConversationId, Conversation, ImageMessageType, Message, MessageBase, VideoMessageType } from "~/entities"
import {
  AtMessageObject,
  CONVERSATION_TYPE,
  EditOperatorsGroupEvent,
  InviteGroupEvent,
  LeaveGroupEvent,
  MessageObject,
  RemoveMemberGroupEvent,
  TransferOwnerGroupEvent,
  TYPE_MESSAGE_MAPPING,
} from "~/proto"
import { IMServerMessage_ServerMsgType, PaymentNoticeMessage, PaymentNoticeMessage_BizType } from "~/proto/im_message"
import { PaymentNoticeDialogHistory } from "~/services/java/biz-sdk/DialogServie"
import { MESSAGE_STATUS } from "~/services/java/biz-sdk/MessageService"
import { session } from "~/session"
import {
  deleteEnqueueMessage,
  enqueueSendMessage,
  getContentTranslateConfigByConversationId,
  getConversationDBById,
  groupModule,
  messagesModule,
  queryUserRoleConfig,
  setRecallGroupIDMembers,
  translationText,
  updateConversationDB,
  updateMessage,
} from "~/StateManager"
import { getMessageByIdDB } from "~/StateManager/Init/loadMessage"
import { getMessageVisible } from "~/thunks/messages/utils"
import { jsonParse } from "~/utils/common"
import { setConversationLatestMessage } from "~/utils/conversations"
import { getOneGroupChatMemberById } from "~/utils/groupChatMembers"
import { getOneGroupChatById } from "~/utils/groupChats"
import { getOneUserById } from "~/utils/users"

import { EntityId } from "./entity"
import { makeFileUrl } from "./files"
import { generateId } from "./generateId"
import { MessageType } from "./messages"

/**
 * 创建消息实体的函数
 *
 * @param {CONVERSATION_TYPE} conversationType - 对话类型
 * @param {EntityId} targetId - 目标实体的ID
 * @param {MessageObject} messageObject - 消息对象
 * @param {EntityId} [referenceId] - 引用消息的ID（可选）
 * @param {boolean} [blockListOnTime] - 是否在黑名单上显示时间（可选）
 *
 * @returns {Message|undefined} - 创建的消息实体，如果创建失败则返回undefined
 */
export const createMessage = (
  conversationType: CONVERSATION_TYPE,
  targetId: EntityId,
  messageObject: MessageObject,
  referenceId?: EntityId,
  blockListOnTime?: boolean,
): Message | undefined => {
  const conversationId = buildConversationId(conversationType, targetId)
  const queueId: EntityId = `${conversationId}-queue-${generateId()}`

  const messageBase: MessageBase = {
    id: queueId,
    conversationId,
    targetId,
    fromUserId: session.userId,
    timestamp: new Date().getTime(),
    referenceId,
    conversationType,
    blockListOnTime,
    readStatus: undefined,
  }

  return { ...messageObject, ...messageBase }
}

/**
 * 执行批量操作。
 *
 * @param {Message} message - 要执行批量操作的消息对象。
 * @returns {Promise<void>} 执行操作的Promise。
 *
 * @throws {Error} 如果执行失败，则抛出错误。
 *
 */
export const executeBatchOperations = async (message: Message) => {
  const conversationId = message.conversationId
  const messageId = message.id
  const newMessage: any = {}

  if (message.type === "RECALL") {
    newMessage.recallStatus = MESSAGE_STATUS.RECALL
  } else if (message.type === "DELETE") {
    newMessage.recallStatus = MESSAGE_STATUS.DELETED
  }

  const messagesUpdate = { ...message, ...newMessage }

  await fetchRecallGroupIDMembers(messagesUpdate)
  await deleteMessage(messagesUpdate)

  if (message.type === "RECALL" && !onHandleAboutGroupMessageSwitch(message)) {
    return
  }

  // 撤回和删除单独处理
  if (message.type === "DELETE") {
    return
  }
  // 判断消息是否展示，不在messageBool出现的类型为true

  const batchOperations = [
    messagesModule.dispatch(updateMessage({ id: messageId, properties: messagesUpdate, conversationId })),
    translateMessage(message),
  ].filter(Boolean)

  await Promise.all(batchOperations)
}

// 将数据写入本地，同时判断会话未读数是否-1，和更新会话ID和时间
const writeMessage = async (message: Message) => {
  const { id, conversationId, body, type } = message

  if (type === "DELETE" || type === "RECALL") {
    const { messageId } = body
    const currentConversation = await getConversationDBById(conversationId)
    const prevMessage = await getMessageByIdDB(messageId, conversationId)

    // 修改本地消息
    if (prevMessage) {
      const newMessage: Partial<Message> = {
        type,
        id: prevMessage.id,
      }

      if (type === "DELETE") {
        Object.assign(newMessage, message)
      }

      messagesModule.dispatch(updateMessage({ id: prevMessage.id, properties: newMessage, conversationId }))
    }

    // 设置未读数字
    let unreadCount: null | number = null

    if (!prevMessage?.inComingRead) {
      // 查看当前会话
      unreadCount = Number(currentConversation?.unreadCount || 1) - 1
    }

    setTimeout(() => {
      const properties: Partial<Conversation> = {}

      // 若操作的id 和会话id 不相同则会话消息id和时间不动
      if (currentConversation?.latestMessageId === prevMessage?.id) {
        properties["latestMessageTimestamp"] = Date.now()
        properties["latestMessageId"] = type === "RECALL" ? id : messageId
      }

      if (unreadCount !== null) {
        properties.unreadCount = unreadCount
      }

      // 若不需要修改数据将直接退出
      if (!Object.keys(properties).length) return

      updateConversationDB(message.conversationId, properties)
    }, 100)
  }
}
// 删除消息通知
const deleteMessage = async (message: Message) => {
  await writeMessage(message)
}

// 在群中将撤回的相关用户信息放在状态管理中
async function fetchRecallGroupIDMembers(message: Message) {
  if (message.type === "RECALL") {
    const { fromUserId, targetId, conversationType, body } = message

    const { ext } = body

    await writeMessage(message)

    if (conversationType !== CONVERSATION_TYPE.GROUP) return

    // 将当前用户在群成员的角色
    const currentMember = await getOneGroupChatMemberById(targetId, session.userId)

    currentMember &&
      groupModule.dispatch(setRecallGroupIDMembers(`${String(targetId)}_${session.userId}`, currentMember))
    const fromMember = await getOneGroupChatMemberById(targetId, fromUserId)
    fromMember && groupModule.dispatch(setRecallGroupIDMembers(`${String(targetId)}_${fromUserId}`, fromMember))
    const member = ext && (await getOneGroupChatMemberById(targetId, ext))
    member && groupModule.dispatch(setRecallGroupIDMembers(`${String(targetId)}_${ext}`, member))
  }
}

// 接受消息时自动翻译
async function translateMessage(message: Message) {
  const isShowTranslation = queryUserRoleConfig("translation_switch")

  if (!isShowTranslation) return

  const contentTranslateConfig = getContentTranslateConfigByConversationId(message.conversationId)

  if (!contentTranslateConfig || !contentTranslateConfig.isAutoTranslate) return

  const { targetLang, channel } = contentTranslateConfig
  const { id, type, fromUserId } = message

  if (!["TEXT", "AT"].includes(type) || fromUserId === session.userId) return

  const translationMessage = { ...message } as AtMessageObject
  const { translate, ...messageBody } = translationMessage.body

  // 接收消息若有翻译 则将翻译的放到原文上，再次进行翻译
  if (translate) {
    translationMessage.body = { ...messageBody, content: translate || "", translate }
  }

  try {
    await translationText(translationMessage, id, { translationChannel: channel, translationLanguage: targetLang })
  } catch (e) {
    console.log(e)
  }
}

// 提取出 TEXTMessage 中 的 表情，和 @数据
export function extractTEXTContentEmojiANDAt(message: AtMessageObject) {
  const {
    body: { content, atRecord = {} },
  } = message

  const textAtRecord: string[] = []
  const textEmoji: string[] = []
  const testBracket: string[] = []
  let messageContent = content

  // 提取中括号内的文本
  const bracketContent = messageContent.match(/\[(.*?)\]/g)

  if (bracketContent) {
    testBracket.push(...bracketContent)
    messageContent = messageContent.replace(/\[.*?\]/g, "") // 移除中括号及其内容
  }

  if (Object.keys(atRecord).length) {
    const atRecordArrANDRegExp = {
      atRecord: Object.keys(atRecord),
      charToRemove: (value: string) => `\v${value}\v`,
    }

    if (!/\v\d+\v/.test(messageContent)) {
      atRecordArrANDRegExp.atRecord = Object.values(atRecord)
      atRecordArrANDRegExp.charToRemove = (value: string) => `@${value}`
    }

    messageContent = atRecordArrANDRegExp.atRecord.reduce((previousValue, currentValue) => {
      const charToRemove = atRecordArrANDRegExp.charToRemove(currentValue)
      const regex = new RegExp(charToRemove, "g")

      return previousValue.replace(regex, () => {
        textAtRecord.push(charToRemove)

        return ""
      })
    }, messageContent)
  }

  messageContent = emojis.reduce((previousValue, currentValue) => {
    if (previousValue.includes(currentValue)) {
      previousValue = previousValue.replace(new RegExp(currentValue, "g"), () => {
        textEmoji.push(currentValue)

        return ""
      })
    }

    return previousValue
  }, messageContent)

  return {
    content: messageContent,
    atRecord: textAtRecord, // 其他@提及的文本
    emoji: textEmoji, // 包含表情文本和@提及的文本（如果有）
    testBrackets: testBracket, //包含中括号内的文本和
  }
}

// 替换为翻译的
export function showTranslateText() {}

// 关于关闭群提示的判断，输入：message，输出：消息展示为true；不展示为false
export const onHandleAboutGroupMessageSwitch = (message: Message) => {
  const { type, body } = message

  if (type === "RECALL" && message.recallStatus === 1 && !getMessageVisible(body?.informUid, body?.informSwitch)) {
    return false
  }

  if (type === "NOTIFICATION" && body.type === "GROUP") {
    const { event: eventBody } = body
    const addGroupString = (arr: string[]) => arr.map((x) => `GROUP_${x}`)
    // GROUP的消息类型
    const messageTypes = ["INVITE", "LEAVE", "REMOVE_MEMBER", "TRANSFER_OWNER", "EDIT_OPERATORS"]

    if (eventBody?.type && addGroupString(messageTypes).includes(eventBody.type)) {
      const { event: eventObj } = eventBody as unknown as
        | InviteGroupEvent
        | LeaveGroupEvent
        | RemoveMemberGroupEvent
        | TransferOwnerGroupEvent
        | EditOperatorsGroupEvent

      if (!getMessageVisible(eventObj?.informUid, eventObj?.informSwitch)) {
        return false
      }
    }
  }

  return true
}

/**
 * 获取当前媒体消息信息
 */
export const generateMediaMessageInfo = (message: ImageMessageType | VideoMessageType, maxHeight: number) => {
  const { type: messageType, body: messageContent } = message
  const mediaWidth = messageContent.width
  const mediaHeight = messageContent.height

  // 保证视频消息首页图片的宽高比例
  const formatHeight = Math.min(maxHeight, mediaHeight || 0)
  const formatWidth = (mediaWidth / mediaHeight) * formatHeight

  // 默认展示路径
  let displayPath = ""

  if (messageType === MessageType.IMAGE) {
    displayPath = makeFileUrl(messageContent.thumbnailPath || messageContent.iImg)
  }

  if (messageType === MessageType.VIDEO) {
    displayPath = makeFileUrl(messageContent.thumbnailPath || messageContent.cImg)
  }

  return {
    mediaWidth,
    mediaHeight,
    formatHeight,
    formatWidth,
    displayPath,
  }
}

// 消息重发
export const resendMessage = (message: Message) => {
  messagesModule.dispatch(
    updateMessage({
      conversationId: message.conversationId,
      id: message.id,
      properties: { type: "DELETE" },
    }),
  )
  messagesModule.dispatch(deleteEnqueueMessage(message.id))

  const queueId: EntityId = `${message.conversationId}-queue-${generateId()}`
  const { senderGroupMemberInfo, ...resMessage } = message
  const newMessage = { ...resMessage, id: queueId }
  enqueueSendMessage(newMessage)
}

// 生成支付通知消息
export function generatePaymentNoticeMessage(message: PaymentNoticeDialogHistory) {
  const otherUserId = session.userId === message.fromUid ? message.toUid : message.fromUid
  const conversationId = buildConversationId(CONVERSATION_TYPE.FRIEND, otherUserId)

  return {
    type: TYPE_MESSAGE_MAPPING[IMServerMessage_ServerMsgType.PaymentNoticeMessage],
    recallStatus: MESSAGE_STATUS.NORMAL,
    ackMsgId: message.smsgId,
    id: message.smsgId || message.id,
    conversationId,
    fromUserId: message.fromUid,
    targetId: otherUserId,
    body: jsonParse(message.messageBody),
    referenceId: "",
    timestamp: message.sendTime,
    conversationType: CONVERSATION_TYPE.FRIEND,
    senderName: message.nick,
    senderAvatar: message.icon,
  }
}

// 返回支付消息摘要内容
export function formatPaymentNoticeSummary(messageBody: PaymentNoticeMessage) {
  switch (messageBody.bizType) {
    case PaymentNoticeMessage_BizType.RED_PACKET_REFUND_IN:
      return t("钱包账户-红包退回")
    case PaymentNoticeMessage_BizType.SYS_RECHARGE:
      return t("钱包账户-系统充值")
    case PaymentNoticeMessage_BizType.SYS_DEDUCTION:
      return t("钱包账户-系统扣减")
    case PaymentNoticeMessage_BizType.POINT_EXCHANGE_IN:
      return t("钱包账户-积分兑换")
  }
}

// 返回红包对应的信息
export async function formatRedPacketRefundContent(redPacketInfo: any) {
  const redPacketTargetType = redPacketInfo.targetType

  if (!redPacketTargetType) return ""

  // targetType 1：好友 2：群组
  if (redPacketTargetType === 2) {
    // 群聊信息
    const groupInfo = await getOneGroupChatById(redPacketInfo.targetId)
    const groupName = groupInfo?.name || redPacketInfo.targetName

    return t("群聊红包退回退款原因", { groupName, interpolation: { escapeValue: false } })
  } else {
    // 单聊信息
    const userInfo = await getOneUserById(redPacketInfo.targetId)
    const userName = userInfo?.nickname || redPacketInfo.targetName

    return t("单聊红包退回退款原因", { userName, interpolation: { escapeValue: false } })
  }
}
