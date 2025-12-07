import { useTranslation } from "react-i18next"

import { ContextMenuItem } from "~/components"
import { Message } from "~/entities"
import { useTranslationMessage } from "~/hooks"
import { AtMessageObject } from "~/proto"
import { messageChangeStatus } from "~/StateManager"

type Props = {
  message: Message
}

export function TranslateMenuItem(props: Props) {
  const { message } = props
  const { t } = useTranslation()
  const { translationMessage, onTranslate } = useTranslationMessage(message.id, message.conversationId)
  async function onClickTranslate(e: any) {
    // e.stopPropagation()
    try {
      await onTranslate(message as AtMessageObject)
    } catch (error: any) {
      console.log(error)
    }
  }
  function onClickHideTranslate() {
    messageChangeStatus({ ...translationMessage, showStatus: false }, message.id)
  }

  return (
    <>
      <ContextMenuItem onClick={onClickTranslate}>{t("翻译")}</ContextMenuItem>
      {!!translationMessage?.showStatus && (
        <ContextMenuItem onClick={onClickHideTranslate}>{t("隐藏译文")}</ContextMenuItem>
      )}
    </>
  )
}
