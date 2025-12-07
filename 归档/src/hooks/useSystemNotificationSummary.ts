import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { Message } from "~/entities"
import { useRecallMessage } from "~/hooks"
import { NetCallMessage } from "~/proto/im_message"
import { MESSAGE_STATUS } from "~/services/java/biz-sdk/MessageService"
import { CallType } from "~/services/java/biz-sdk/ZeGoService"
import { session } from "~/session"
import { LocalCallType } from "~/store"
import { renderTextMessageContent } from "~/utils"

export const useSystemNotificationSummary = () => {
  const { t } = useTranslation()

  const { generateReCallMessage } = useRecallMessage()

  return useCallback(
    (message: Message) => {
      if (message?.recallStatus === MESSAGE_STATUS.RECALL) {
        //  元数据中的 status 字段的值为 2时， 表示当前消息为撤回的消息
        return generateReCallMessage(message)
      }

      // 返回消息摘要内容
      switch (message.type) {
        case undefined:
          return ""
        case "TEXT":
          // return replaceEmojiMark(message.body.content)
          // 系统消息不支持emoji图片，不用额外处理
          return message.body.translate || message.body.content
        case "IMAGE":
          return `[${t("图片")}]`
        case "VIDEO":
          return `[${t("视频")}]`
        case "FILE":
          return `[${t("文件")}]`
        case "LOCATION": {
          return `[${t("定位信息")}]`
        }
        case "CARD":
          return `[${t("个人名片")}] ${message.body?.userName}`
        case "RECALL":
          return generateReCallMessage(message)
        case "AT":
          return (
            renderTextMessageContent({
              content: message.body.content,
              atRecord: message.body.atRecord,
              // plainMapper: replaceEmojiMark,
              // 系统消息不支持emoji图片，不用额外处理
              plainMapper: (plain) => plain,
            }) as string[]
          ).join("")
        case "DELETE":
          return `[${t("消息已删除")}]`
        case "NULL":
          if (message.body.type === "RECALL") {
            return generateReCallMessage(message)
          }

          return `[${t("消息已删除")}]`
        case "NOTIFICATION": {
          return `[${t("群公告")}]`
        }
        case "VOICE":
          return `[${t("语音")}]`
        case "FORWARD":
          return `[${t("会话记录")}]`
        case "SYSTEM_NOTIFICATIONS":
          return `[${t("系统通知")}]`
        case "GROUP_NOTIFICATION": {
          return `[${t("群公告")}]`
        }
        case "NET_CALL": {
          // 1: 语音
          const { callType } = message as unknown as NetCallMessage

          return t("通话类型标题", {
            mode: callType === LocalCallType.Audio ? CallType.Voice : CallType.Video ? t("语音") : t("视频"),
          })
        }
        case "SRICKERS":
        case "GAME_STICKERS": {
          return `[${t("表情")}]`
        }
        case "RED_PACKET": {
          return session.isShowWallet ? t("[红包] 恭喜发财，步步高升") : ""
        }
        default:
          console.error("不支持的消息类型-useSystemNotificationSummary", message)

          return ` `
      }
    },
    [generateReCallMessage, t],
  )
}
