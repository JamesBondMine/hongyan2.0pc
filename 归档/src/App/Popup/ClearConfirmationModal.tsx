import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal } from "~/components"
import { useClearMsg, useCurrentConversation } from "~/hooks"
import { popupModule, setClearMessageModal, updateLocationMessage } from "~/StateManager"
import { Grid, Box } from "~/system"

/**
 * 删除模态确认对话框
 *
 * @returns 删除模态确认对话框节点
 */

export const ClearConfirmationModal = () => {
  const { t } = useTranslation()
  const currentConversation = useCurrentConversation()
  const handleClearMsg = useClearMsg()

  const onConfirmDelete = useCallback(async () => {
    await handleClearMsg(currentConversation)
    popupModule.dispatch(setClearMessageModal(undefined))
    // 清除定位消息
    updateLocationMessage()
  }, [handleClearMsg, currentConversation])

  const onCancel = () => {
    popupModule.dispatch(setClearMessageModal(undefined))
  }

  if (!currentConversation) {
    return null
  }

  return (
    <ConfirmationModal title={t("提示")} onConfirm={onConfirmDelete} onCancel={onCancel}>
      <Grid container flexDirection="column" gap={10}>
        <Box color="text.foreground">{t("清空聊天记录")}</Box>
      </Grid>
    </ConfirmationModal>
  )
}
