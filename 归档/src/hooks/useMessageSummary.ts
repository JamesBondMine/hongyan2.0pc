import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { impossibleNickName } from "~/App/View/NotificationMessageContent"
import { Message, MessageSendFailedReason } from "~/entities"
import { useGetUserDisplayName } from "~/hooks/users"
import { CONVERSATION_TYPE } from "~/proto"
import { NetCallMessage } from "~/proto/im_message"
import { MESSAGE_STATUS } from "~/services/java/biz-sdk/MessageService"
import { session } from "~/session"
import { fetchUser } from "~/StateManager"
import { LocalCallType } from "~/store"
import {
  displayNameForStore,
  EntityId,
  formatPaymentNoticeSummary,
  renderTextMessageContent,
  replaceEmojiMark,
} from "~/utils"
import { htmlEscape } from "~/utils/common"

import { useGetConversationUser } from "./conversations"
import { useGetTranslationMessage, useMessageById, useRecallMessage } from "./messages"
import { useGetNotificationContent } from "./useGetNotificationContent"

/**
 * 返回消息摘要
 *
 * @param messageId 消息 ID
 * @param isConversation 是否是会话摘要
 * @param conversationTargetId
 * @param message 会话最后一条消息
 * @returns 消息摘要
 */
export const useMessageSummary = (
  messageId?: EntityId,
  isConversation?: boolean,
  conversationTargetId?: EntityId,
  messageContent?: Message,
) => {
  const { t } = useTranslation()
  const getUserDisplayName = useGetUserDisplayName()
  const getNotificationContent = useGetNotificationContent()
  const translationMessage = useGetTranslationMessage(messageContent?.id || messageId || "")
  // 读取消息和用户
  const message = useMessageById(String(messageId)) || messageContent
  // const messageUser = useGetUserById(String(message?.fromUserId))
  // 根据会话类型查询用户信息
  const messageUser = useGetConversationUser(message?.conversationId, message?.fromUserId)
  const { generateReCallMessage } = useRecallMessage()
  const fetchUserFn = useCallback(async (id: string) => {
    fetchUser(id)
  }, [])

  const addFromUserNickname = useCallback(
    (summary: string) => {
      if (!isConversation) {
        let nickname = getUserDisplayName(messageUser)

        if (nickname) {
          nickname = htmlEscape(nickname)
        }

        return `${nickname}: ${summary}`
      } else {
        if (message && message.conversationType === CONVERSATION_TYPE.GROUP && message.fromUserId !== session.userId) {
          let nickname = messageUser ? getUserDisplayName(messageUser) : message.nick || message.senderName

          if (nickname) {
            nickname = htmlEscape(nickname)
          }

          return `${nickname}: ${summary}`
        }

        return summary
      }
    },
    [fetchUserFn, isConversation, message?.fromUserId, getUserDisplayName, messageUser],
  )

  if (!messageId) return undefined
  // 从数据库加载消息
  // useEffect(() => void (messageId !== undefined && loadMessagesByIds([messageId])), [messageId])

  if (message && message.id) {
    const status = message.messageFailed

    if (status === MessageSendFailedReason.NotFriendFailure) {
      return t("被删除好友发送消息提示，请先") + t("添加好友")
    }

    if (status === MessageSendFailedReason.BlockListFailure) {
      return message.isIBlockMessage ? t("你已将对方加入黑名单") : t("对方已拒绝接受你的消息")
    }

    if (status === MessageSendFailedReason.AccountCancellationsFailure) {
      return t("该用户已注销")
    }
  }

  if (message?.recallStatus === MESSAGE_STATUS.DELETED) {
    return " "
  } else if (message?.recallStatus === MESSAGE_STATUS.RECALL) {
    return generateReCallMessage(message)
  }

  if (conversationTargetId && conversationTargetId !== message?.conversationId) {
    return undefined
  }

  // 返回消息摘要内容
  switch (message?.type) {
    case undefined:
      return undefined
    case "TEXT": {
      let content: string = message.body.content

      if (message.fromUserId !== session.userId) {
        content = message.body.translate || message.body.content

        if (translationMessage && translationMessage.showStatus && translationMessage.translateContent) {
          content = translationMessage.translateContent
        }
      }

      content = htmlEscape(content)

      return addFromUserNickname(replaceEmojiMark(content))
    }

    case "IMAGE":
      return addFromUserNickname(`[${t("图片")}]`)
    case "VIDEO":
      return addFromUserNickname(`[${t("视频")}]`)
    case "FILE":
      // return addFromUserNickname(`[${t("文件")}] ${displayNameForStore(message.body?.name)}`)11
      return addFromUserNickname(`[${t("文件")}] ${htmlEscape(message.body?.name || "")}`)

    case "LOCATION": {
      return addFromUserNickname(`[${t("定位信息")}] ${htmlEscape(message.body?.name || "")}`)
    }
    case "CARD":
      return addFromUserNickname(`[${t("个人名片")}] ${htmlEscape(message.body?.nickName || "")}`)
    case "RECALL":
      return generateReCallMessage(message)
    case "AT": {
      let content =
        message.fromUserId === session.userId ? message.body.content : message.body.translate || message.body.content
      content = htmlEscape(content)
      const atRecord = Object.keys(message.body.atRecord).reduce<Record<string, string>>((acc, key) => {
        const name = message.body.atRecord[key]
        acc[key] = htmlEscape(name)

        return acc
      }, {})

      return addFromUserNickname(
        (
          renderTextMessageContent({
            content,
            atRecord: atRecord,
            plainMapper: replaceEmojiMark,
          }) as string[]
        ).join(""),
      )
    }
    case "SRICKERS":
    case "GAME_STICKERS":
      return addFromUserNickname(`[${t("表情")}]`)
    case "NULL":
      if (message.body.type === "RECALL") {
        return generateReCallMessage(message)
      }

      return " "
    case "GROUP_NOTIFICATION":
    case "NOTIFICATION": {
      const res = getNotificationContent(message, isConversation)

      if (res && isConversation && res.indexOf(impossibleNickName) > -1) {
        return undefined
      }

      return res
    }
    case "VOICE":
      return addFromUserNickname(`[${t("语音")}]`)
    case "FORWARD":
      return addFromUserNickname(`[${t("会话记录")}]`)
    case "SYSTEM_NOTIFICATIONS":
      return `${htmlEscape(message.body.title || "")}`
    case "NET_CALL": {
      // 1: 语音
      const { callType } = message.body as unknown as NetCallMessage

      return t("通话类型标题", {
        mode: callType === LocalCallType.Audio ? t("语音") : t("视频"),
      })
    }
    case "DELETE": {
      return addFromUserNickname(`[${t("消息已删除")}]`)
    }
    case "RED_PACKET": {
      return session.isShowWallet ? t("[红包] 恭喜发财，步步高升") : ""
    }
    case "PAYMENT_NOTICE": {
      return session.isShowWallet ? formatPaymentNoticeSummary(message.body) : ""
    }
    default:
      console.error("不支持的消息类型-useMessageSummary", message)

      return ` `
  }
}
