import { useTranslation } from "react-i18next"

import { ContextMenuItem } from "~/components"
import { Message } from "~/entities"
import { useTranslationMessage } from "~/hooks"
import { TextMessageObject } from "~/proto"
import { session } from "~/session"
import { canvasImageCopy, renderTextMessageContent } from "~/utils"

type Props = {
  message: Message
}

export function CopyMenuItem(props: Props) {
  const { message } = props
  const { t } = useTranslation()
  const { translationMessage } = useTranslationMessage(message.id, message.conversationId)

  async function onClickCopy() {
    try {
      if (message.type === "IMAGE") {
        // 使用优化的图片复制功能
        const url = message.body.thumbnailPath || message.body.iImg || message.body.path || message.body.name
        // console.log("=>(CopyMenuItem.tsx:25) message", message)
        await canvasImageCopy(url)
        // await optimizedImageCopy(url)

        return
      }

      const { body } = message as TextMessageObject

      let content = body.content

      if (message.fromUserId !== session.userId && body.translate) {
        content = body.translate
      }

      // 复制 @ 消息时处理为纯文本内容
      if (message.type === "AT") {
        content = renderTextMessageContent({
          content,
          atRecord: message.body.atRecord,
        }).join("")
      }

      navigator.clipboard.writeText(content)
    } catch (e) {
      console.log(e)
    }
  }

  async function onClickCopyTranslation() {
    if (!translationMessage?.translateContent) return

    try {
      navigator.clipboard.writeText(translationMessage.translateContent)
    } catch (e) {
      console.log(e)
    }
  }

  if (translationMessage?.showStatus && !translationMessage?.errorStatus && translationMessage?.translateContent) {
    return (
      <>
        <ContextMenuItem onClick={onClickCopy}>{t("复制原文")}</ContextMenuItem>
        <ContextMenuItem onClick={onClickCopyTranslation}>{t("复制译文")}</ContextMenuItem>
      </>
    )
  }

  return <ContextMenuItem onClick={onClickCopy}>{t("复制")}</ContextMenuItem>
}
