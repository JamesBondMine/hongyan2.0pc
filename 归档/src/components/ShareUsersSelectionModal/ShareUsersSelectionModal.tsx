import { useKeyPress } from "ahooks"
import React from "react"
import { useTranslation } from "react-i18next"

import { UserSelectModal } from "~/components"
import { useCurrentForwardCardMessage, useSendMessage } from "~/hooks"
import { useUpdateShareSelectionModalVisible } from "~/hooks/globalModals/actionDispatchers"
import { CONVERSATION_TYPE, MessageObject } from "~/proto"
import { updateCurrentForwardCardMessage } from "~/store"
import { Box } from "~/system"

export const ShareUsersSelectionModal = () => {
  const { t } = useTranslation()

  const currentForwardCardMessage = useCurrentForwardCardMessage()
  useKeyPress("ESC", () => onCancel && onCancel())
  const updateShareSelectionModalVisible = useUpdateShareSelectionModalVisible()

  const onCancel = () => {
    updateShareSelectionModalVisible(false)
  }

  const sendMessage = useSendMessage()

  // 确认选择用户
  const onSelectConfirm = (users: any[]) => {
    const forwardMessages = users.map((item) => {
      return {
        conversationType: item.type as CONVERSATION_TYPE,
        targetId: item.id,
        messageObject: {
          body: currentForwardCardMessage,
          type: "CARD",
        },
      }
    })

    forwardMessages.forEach(async (item) => {
      const { conversationType, targetId, messageObject } = item
      await sendMessage(conversationType, targetId, messageObject as MessageObject)
    })
    // reset
    updateShareSelectionModalVisible(false)
    updateCurrentForwardCardMessage(undefined)
  }

  return (
    <UserSelectModal
      zIndex={300}
      type="selectMemberAndGroup"
      isLimitMessageInterval={true}
      title={t("邀请好友对话框标题")}
      onConfirm={onSelectConfirm}
      onCancel={onCancel}
      addonNode={
        <Box px={15} py={10} fontSize={14} color="common.foreground" bgcolor="usersSelectionModal.background">
          {`[${t("个人名片")}]`}
        </Box>
      }
    />
  )
}
