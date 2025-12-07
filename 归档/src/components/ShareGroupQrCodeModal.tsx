import { useKeyPress } from "ahooks"
import React from "react"
import { useTranslation } from "react-i18next"

import { UserSelectModal } from "~/components"
import { useCurrentGroupQrCodeMessage, useSendFileMessage, useUpdateGroupQrCodeMessage } from "~/hooks"
import { useUpdateShareGroupQrCodeModalVisible } from "~/hooks/globalModals/actionDispatchers"
import { CONVERSATION_TYPE } from "~/proto"
import { Box } from "~/system"

export const ShareGroupQrCodeModal = () => {
  const { t } = useTranslation()

  useKeyPress("ESC", () => onCancel && onCancel())
  const updateShareGroupQrCodeModalVisible = useUpdateShareGroupQrCodeModalVisible()
  const currentGroupQrCodeMessage = useCurrentGroupQrCodeMessage()
  const updateGroupQrCodeMessage = useUpdateGroupQrCodeMessage()

  const onCancel = () => {
    updateShareGroupQrCodeModalVisible(false)
  }
  const sendFileMessage = useSendFileMessage()

  // 确认选择用户
  const onSelectConfirm = (users: any[]) => {
    const forwardMessages = users.map((item) => {
      return {
        conversationType: item.type as CONVERSATION_TYPE,
        targetId: item.id,
        ...currentGroupQrCodeMessage!,
      }
    })

    forwardMessages.forEach((item) => {
      sendFileMessage(item)
    })
    // reset
    updateGroupQrCodeMessage(undefined)

    updateShareGroupQrCodeModalVisible(false)
  }

  return (
    <UserSelectModal
      type="selectMemberAndGroup"
      title={t("邀请好友对话框标题")}
      isLimitMessageInterval={true}
      onConfirm={onSelectConfirm}
      onCancel={onCancel}
      addonNode={
        <Box px={15} py={10} fontSize={14} color="common.foreground" bgcolor="usersSelectionModal.background">
          {`[${t("图片")}]`}
        </Box>
      }
    />
  )
}
