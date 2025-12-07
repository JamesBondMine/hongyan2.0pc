import { useCallback, useState } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal } from "~/components"
import { useFlashToast, useMessageById } from "~/hooks"
import { messages } from "~/services"
import { messagesModule, popupModule, setRecallConfirmationModal, updateMessage } from "~/StateManager"
import { EntityId } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

/**
 * 撤回模态确认对话框
 *
 * @returns 撤回模态确认对话框节点
 */
export const RecallConfirmationModal = (props: { messageId: EntityId }) => {
  const { messageId } = props
  const { t } = useTranslation()

  const [recallLoading, setRecallLoading] = useState(false)
  const message = useMessageById(String(messageId))

  const unsetRecallConfirmationModalMessageId = useCallback(
    () => popupModule.dispatch(setRecallConfirmationModal(undefined)),
    [],
  )

  const flashToast = useFlashToast()
  const onConfirmRecall = useCallback(async () => {
    if (!message) {
      return
    }

    if (recallLoading) {
      flashToast("正在撤回，请勿重复撤回")

      return
    }

    try {
      setRecallLoading(true)
      const isRecall = await messages.recallMessage(message)
      setRecallLoading(false)

      if (isRecall) {
        unsetRecallConfirmationModalMessageId()
        // 撤回成功后，先手动将本地数据修改为撤回类型，因为服务端可能会比较慢，造成界面感觉响应慢
        messagesModule.dispatch(
          updateMessage({
            conversationId: message.conversationId,
            id: message.id,
            properties: { id: message.id, type: "RECALL", recallStatus: 2 },
          }),
        )
      }
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      setRecallLoading(false)
    }
  }, [flashToast, message, unsetRecallConfirmationModalMessageId, recallLoading])

  return (
    <ConfirmationModal
      title={t("撤回消息确认对话框标题")}
      onConfirm={onConfirmRecall}
      onCancel={unsetRecallConfirmationModalMessageId}
    >
      {t("撤回消息确认对话框内容")}
    </ConfirmationModal>
  )
}
