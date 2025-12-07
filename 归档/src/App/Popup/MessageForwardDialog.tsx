import React, { useCallback, useState } from "react"
import { useTranslation } from "react-i18next"

import { UserSelectModal } from "~/components"
import { useTransmitMessage, useConversationByRouteParams } from "~/hooks"
import { SelectUserGroupItem } from "~/proto"
import { session } from "~/session"
import { popupModule, setMessageForwardDialog, usePopupModel } from "~/StateManager"
import { Box } from "~/system"

/**
 * 消息转发对话框
 *
 * @returns 消息转发对话框节点
 */
export const MessageForwardDialog: React.FC = () => {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)

  // 转发消息 对话框设置和关闭对话框的函数
  const messageForwardDialog = usePopupModel("messageForwardDialog")
  const currentConversation = useConversationByRouteParams()
  // 会话的用户列表或经筛选好友的用户列表

  const transmitMessage = useTransmitMessage()

  const unsetMessageForwardDialog = useCallback(() => {
    popupModule.dispatch(setMessageForwardDialog(undefined))
  }, [])

  if (!messageForwardDialog) return null

  const { entity: message } = messageForwardDialog

  const onConfirmClick = async (selectedTarget: SelectUserGroupItem[]) => {
    if (!message || !currentConversation) return

    setLoading(true)

    try {
      await transmitMessage(
        [{ ...message, referenceId: "", originFromUserId: message.fromUserId, fromUserId: session.userId }],
        selectedTarget,
      )
      unsetMessageForwardDialog()
    } catch (error) {
      console.log("error:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    // SIGN-转发
    <UserSelectModal
      title={t("转发")}
      type="selectMemberAndGroup"
      isPreCheck={true}
      isLimitMessageInterval={true}
      confirmLoading={loading}
      messageCount={1}
      addonNode={
        <Box px={15} py={10} fontSize={14} color="common.foreground" bgcolor="usersSelectionModal.background">
          {`[${t("转发")}]`}
        </Box>
      }
      onConfirm={(users) => {
        onConfirmClick(
          users.map((item) => ({
            type: item.type || "FRIEND",
            id: item.id,
            avatar: item.avatar,
            name: item.nickname,
          })) as SelectUserGroupItem[],
        )
      }}
      onCancel={unsetMessageForwardDialog}
    />
  )
}
