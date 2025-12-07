import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { Message } from "~/entities"
import { IMChatMessage_MessageType } from "~/proto/im_message"

export const useGroupSendingSummery = (message?: Message) => {
  const { t } = useTranslation()

  return useCallback(() => {
    if (!message) return ""

    // 返回消息摘要内容
    switch (message.type) {
      case "TEXT": {
        return message?.body?.content
      }

      case "IMAGE":
        return `[${t("图片")}]`
      case "VIDEO":
        return `[${t("视频")}]`
      case "FILE":
        return `[${t("文件")}]`
      case "SRICKERS":
      case "GAME_STICKERS":
        return `[${t("表情")}]`
      default:
        return `未知的消息类型: ${message.type}`
    }
  }, [t, message])
}
