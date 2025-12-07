import { useToggle } from "ahooks"
import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { Checkbox, ConfirmationModal } from "~/components"
import { Message, MessageSendFailedReason, MessageStatus } from "~/entities"
import {
  useCurrentConversation,
  useDeleteMessages,
  useGetMessageStatus,
  useGetGroupById,
  useMultipleSelectedMessages,
  useUpdateMultipleDeleteModalVisible,
  useUpdateMultipleSelectVisible,
} from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { messages } from "~/services"
import { session } from "~/session"
import { Grid } from "~/system"

/**
 * 多选删除模态确认对话框
 *
 * @returns 删除模态确认对话框节点
 */
export const MultipleDeleteConfirmationModal: React.FC = () => {
  const { t } = useTranslation()

  const currentConversation = useCurrentConversation()
  const group = useGetGroupById(currentConversation?.targetId)
  const currentGroupMemberRole = group?.currentUserRole
  const multipleSelectMessages = useMultipleSelectedMessages()
  const updateMultipleDeleteModalVisible = useUpdateMultipleDeleteModalVisible()
  const updateMultipleSelectVisible = useUpdateMultipleSelectVisible()
  const getMessageStatus = useGetMessageStatus()

  const [biDirectionDelete, { setLeft: disableBiDirectionDelete, toggle: toggleBiDirectionDelete }] = useToggle(false)
  const deleteMessages = useDeleteMessages()
  const onConfirmDelete = useCallback(async () => {
    if (!currentConversation) {
      return
    }

    const messageList = Object.values(multipleSelectMessages)
    const notFailureMessageList: Message[] = []
    messageList.forEach((item) => {
      let status: MessageStatus = "SENDING"

      if (item) {
        status = getMessageStatus(item.id, item.readStatus)
      }

      if (status !== MessageSendFailedReason.NetWorkFailure) {
        notFailureMessageList.push(item)
      }
    })

    const messageIDList = notFailureMessageList.map((item) => item.id)
    await messages.deleteMessages(currentConversation, messageIDList, biDirectionDelete)

    disableBiDirectionDelete()
    deleteMessages(messageIDList)
    updateMultipleDeleteModalVisible(false)
    updateMultipleSelectVisible(false)
  }, [
    currentConversation,
    multipleSelectMessages,
    biDirectionDelete,
    disableBiDirectionDelete,
    deleteMessages,
    updateMultipleDeleteModalVisible,
    updateMultipleSelectVisible,
    getMessageStatus,
  ])

  if (!currentConversation) {
    return null
  }

  return (
    <ConfirmationModal
      title={t("删除消息确认对话框标题")}
      onConfirm={onConfirmDelete}
      onCancel={() => updateMultipleDeleteModalVisible(false)}
    >
      <Grid container flexDirection="column" gap={10}>
        {group && currentGroupMemberRole !== "MEMBER" && (
          <Grid container flexWrap="nowrap" gap={6} color="text.foreground">
            <Checkbox checked={biDirectionDelete} flexShrink={0} m={2} onClick={toggleBiDirectionDelete} />
            {t("从所有人的设备中删除")}
          </Grid>
        )}
        {currentConversation.type === CONVERSATION_TYPE.FRIEND && (
          <Grid container={true} flexWrap="nowrap" gap={6} color="text.foreground">
            <Checkbox checked={biDirectionDelete} flexShrink={0} m={2} onClick={toggleBiDirectionDelete} />
            {t("从我和当前好友的设备中删除")}
          </Grid>
        )}
      </Grid>
    </ConfirmationModal>
  )
}
