import { EntityId } from "@reduxjs/toolkit"
import { useToggle } from "ahooks"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import { Checkbox, ConfirmationModal } from "~/components"
import { DEFAULT_FRIEND_ID } from "~/constant"
import { Conversation, Message, MessageSendFailedReason } from "~/entities"
import {
  useCurrentConversation,
  useDetailedGroupMemberRecord,
  useFlashToast,
  useGetGroupById,
  useGetMessageStatus,
  useUpdateMultipleSelectVisible,
} from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { messages } from "~/services"
import { session } from "~/session"
import {
  messagesModule,
  popupModule,
  setDeleteConfirmationModal,
  updateConversationDB,
  updateMessage,
  updateTranslateMessage,
  usePopupModel,
} from "~/StateManager"
import { getMessageByIdDB } from "~/StateManager/Init/loadMessage"
import { Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

type IProps = {
  deleteConfirmationModalMessageIds: EntityId[]
  currentConversation: Conversation
}

/**
 * 删除模态确认对话框
 *
 * @returns 删除模态确认对话框节点
 */
export const DeleteConfirmationModal: React.FC = () => {
  const deleteConfirmationModalMessageIds = usePopupModel("deleteConfirmationModal")
  const currentConversation = useCurrentConversation()

  if (!deleteConfirmationModalMessageIds?.length || !currentConversation) return null

  return (
    <DeleteConfirmationModalContent
      deleteConfirmationModalMessageIds={deleteConfirmationModalMessageIds}
      currentConversation={currentConversation}
    />
  )
}

function DeleteConfirmationModalContent(props: IProps) {
  const { deleteConfirmationModalMessageIds, currentConversation } = props

  const { roleConfig: remoteDeleteMessage } = useCurrentRoleConfigById("remoteDeleteMessage")
  const biDirectionDeleteshow = Boolean(remoteDeleteMessage?.configValue)
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const updateMultipleSelectVisible = useUpdateMultipleSelectVisible()
  const getMessageStatus = useGetMessageStatus()
  const group = useGetGroupById(currentConversation?.targetId)
  const groupMembers = useDetailedGroupMemberRecord(currentConversation.id)
  const [biDirectionDelete, { setLeft: disableBiDirectionDelete, toggle: toggleBiDirectionDelete }] = useToggle(false)
  const [delMessages, setMessages] = useState<Message[]>([])
  const isFileAssistant = useMemo(() => {
    return currentConversation?.targetId === DEFAULT_FRIEND_ID.FILE_ASSISTANT
  }, [currentConversation])

  const isOthers = useMemo(() => {
    return delMessages.some((message) => message?.fromUserId !== session.userId)
  }, [delMessages])

  // 全部群成员是否加载完成
  const isAllGroupMemberLoaded = useMemo(() => {
    if (currentConversation.type !== CONVERSATION_TYPE.GROUP) return true

    if (!group?.memberCount) return false

    const membersId = Object.keys(groupMembers)

    return group.memberCount <= membersId.length
  }, [group, groupMembers])

  const deleteOption = useMemo(() => {
    if (isFileAssistant) {
      return (
        <Grid container={true} flexWrap="nowrap" gap={6} color="text.foreground">
          {t("删除消息确认对话框标题")}
        </Grid>
      )
    }

    let textDescribe = ""

    // 此处为远端删除的配置
    // 1.单聊，无，只允许对自己的消息进行远端删除，
    // 2.群，群主允许，对所有人的消息进行远端删除
    // 3.群，管理员允许，对普通人的消息进行远端删除
    // 4.群，普通成员只允许远端删除自己的消息，
    // 5.群，自己的消息时可以进行远端删除的
    if (currentConversation.type === CONVERSATION_TYPE.FRIEND) {
      // 删除消息中 未包含别人的
      if (!isOthers) {
        textDescribe = t("从我和当前好友的设备中删除")
      }
    } else if (group) {
      if (!isOthers) {
        textDescribe = t("从所有人的设备中删除")
      } else {
        if (group.currentUserRole === "OWNER") {
          textDescribe = t("从所有人的设备中删除")
        } else if (group.currentUserRole === "ADMIN") {
          // 群成员未加载完成时，给予提示
          if (!isAllGroupMemberLoaded) {
            return (
              <Grid container={true} flexWrap="nowrap" gap={6} color="text.foreground">
                {t("群数据加载中，只删除当前设备消息")}
              </Grid>
            )
          }

          // 检查管理员要删除的消息是否都为普通用户
          const isMessageMember = delMessages.every(
            (item) => item.fromUserId && groupMembers[item.fromUserId]?.role === "MEMBER",
          )

          if (isMessageMember) {
            textDescribe = t("从所有人的设备中删除")
          }
        }
      }
    }

    if (textDescribe) {
      return (
        <Grid container={true} flexWrap="nowrap" gap={6} color="text.foreground">
          <Checkbox checked={biDirectionDelete} flexShrink={0} m={2} onClick={toggleBiDirectionDelete} />
          {textDescribe}
        </Grid>
      )
    }

    return null
  }, [isOthers, biDirectionDelete, isFileAssistant, group, groupMembers, isAllGroupMemberLoaded, currentConversation])

  const unsetDeleteConfirmationModalMessageId = useCallback(
    () => popupModule.dispatch(setDeleteConfirmationModal(undefined)),
    [],
  )

  useEffect(() => {
    getMessagesByIds()
  }, [deleteConfirmationModalMessageIds])

  async function getMessagesByIds() {
    try {
      const promises = deleteConfirmationModalMessageIds.map(async (deleteMessageId) => {
        try {
          return await getMessageByIdDB(deleteMessageId, currentConversation.id)
        } catch (error) {
          return undefined
        }
      })

      const results = await Promise.all(promises)

      const filteredResults = results.filter((message) => !!message)
      setMessages(filteredResults as Message[])
    } catch (error) {
      console.error(error)
    }
  }

  async function onConfirmDelete() {
    if (!currentConversation) return

    const deleteMessagesIds = delMessages
      .filter((message) => {
        if (!message) return false

        const status = getMessageStatus(message.id, message.readStatus)

        return status !== MessageSendFailedReason.NetWorkFailure
      })
      .map((message) => message?.ackMsgId || "")
    try {
      deleteMessagesIds.length &&
        (await messages.deleteMessages(currentConversation, deleteMessagesIds, biDirectionDelete))
      disableBiDirectionDelete()
      delMessages.forEach((message) => {
        if (!message) return

        messagesModule.dispatch(
          updateMessage({ conversationId: currentConversation.id, id: message.id, properties: { type: "DELETE" } }),
        )

        messagesModule.dispatch(
          updateTranslateMessage({
            loading: false,
            errorStatus: false,
            messageId: message.id,
            showStatus: false,
            translateContent: "",
            isDelete: true,
          }),
        )
      })
      unsetDeleteConfirmationModalMessageId()
      flashToast(t("删除成功"))
      updateMultipleSelectVisible(false)
      // 消息删除后 将会话列表中的消息置空
      const message = delMessages[0]

      if (message) {
        const lastMessage = delMessages.find((item) => item.id === currentConversation.latestMessageId)

        if (lastMessage) {
          updateConversationDB(message.conversationId, {
            latestMessageTimestamp: Date.now(),
            latestMessageId: undefined,
          })
        }
      }
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }

  return (
    <ConfirmationModal
      title={isFileAssistant ? "" : t("删除消息确认对话框标题")}
      onConfirm={onConfirmDelete}
      onCancel={unsetDeleteConfirmationModalMessageId}
    >
      {biDirectionDeleteshow && (
        <Grid container flexDirection="column" gap={10}>
          {deleteOption}
        </Grid>
      )}
    </ConfirmationModal>
  )
}
