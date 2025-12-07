import { EntityId } from "@reduxjs/toolkit"
import { useMount, useToggle } from "ahooks"
import React, { useCallback, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import { UserSelectModal } from "~/components"
import { parseConversationId, User } from "~/entities"
import {
  formatMessages,
  useCurrentConversation,
  useCurrentUser,
  useGetUserDisplayName,
  useMultipleRewardType,
  useMultipleSelectedMessages,
  useSendMessage,
  useTransmitMessage,
  useUpdateMultipleRewardType,
  useUpdateMultipleSelectVisible,
} from "~/hooks"
import { CONVERSATION_TYPE, SelectUserGroupItem } from "~/proto"
import { session } from "~/session"
import { loadUser, popupModule, setDeleteConfirmationModal } from "~/StateManager"
import { Box } from "~/system"
import { MultipleRewardType, NormalMessageObject } from "~/utils/types"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ReactComponent as CloseIcon } from "./assets/delete.svg"
import { ReactComponent as DeleteIcon } from "./assets/delete2.svg"
import { ReactComponent as Forward1Icon } from "./assets/forward1.svg"
import { ReactComponent as Forward2Icon } from "./assets/forward2.svg"

export const MultipleSelectBottomBar: React.FC = () => {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)

  const multipleSelectedMessages = useMultipleSelectedMessages()
  const updateMultipleSelectVisible = useUpdateMultipleSelectVisible()
  const updateMultipleRewardType = useUpdateMultipleRewardType()
  const multipleRewardType = useMultipleRewardType()
  const sendMessage = useSendMessage()
  const currentConversation = useCurrentConversation()
  const isFriendForward = useMemo(() => currentConversation?.type === CONVERSATION_TYPE.FRIEND, [currentConversation])
  const [title, setTitle] = useState("")
  const getUserDisplayName = useGetUserDisplayName()
  const currentUser = useCurrentUser()
  // 角色 删除消息
  const { roleConfig } = useCurrentRoleConfigById()
  const { deleteMessage, remoteDeleteMessage } = roleConfig || ({} as unknown)
  const showDeleteMessage = useMemo(() => {
    if (!deleteMessage?.configValue && !remoteDeleteMessage?.configValue) {
      return false
    }

    return true
  }, [deleteMessage?.configValue, remoteDeleteMessage?.configValue])

  const getTitle = useCallback(async () => {
    let tempTitle = ""

    if (isFriendForward) {
      if (!currentConversation) return

      const [, targetId] = parseConversationId(currentConversation.id)
      const loadPayload = await loadUser({ id: targetId })
      const targetUser = loadPayload as unknown as User
      tempTitle = t("多选转发消息头占位符", {
        user1: getUserDisplayName(currentUser),
        user2: getUserDisplayName(targetUser),
      })
    } else {
      tempTitle = t("群聊的会话记录")
    }

    setTitle(tempTitle)
  }, [currentConversation, currentUser, getUserDisplayName, isFriendForward, t])

  useMount(getTitle)

  const isCombinedForward = useMemo(() => multipleRewardType === MultipleRewardType.COMBINE, [multipleRewardType])

  const [visibleOfUserSelectModal, { set: setVisibleOfUserSelectModal }] = useToggle(false)
  useToggle(false)

  const messageCount = useMemo(() => {
    return Object.keys(multipleSelectedMessages).length || 0
  }, [multipleSelectedMessages])

  const selectedCountLabel = useMemo(
    () =>
      `(${t("多选条数label", {
        count: messageCount,
      })})`,
    [messageCount, t],
  )

  // 选中数据是以对像存储，所以发送是需进行排序，
  const arrOrderlySelectMessages = useMemo(() => {
    return Object.values(multipleSelectedMessages).sort(
      (messageLeft, messageRight) => messageLeft.timestamp - messageRight.timestamp,
    )
  }, [multipleSelectedMessages])

  const handleCloseMultipleSelect = () => {
    updateMultipleSelectVisible(false)
  }

  const handleDeleteMessage = () => {
    popupModule.dispatch(setDeleteConfirmationModal(Object.keys(multipleSelectedMessages)))
  }

  const handleRewardMessage = (multipleRewardType: MultipleRewardType) => {
    updateMultipleRewardType(multipleRewardType)
    setVisibleOfUserSelectModal(true)
  }

  const transmitMessage = useTransmitMessage()

  // 合并转发
  const handleSendMessageCombined = async (selectedTarget: SelectUserGroupItem[]) => {
    if (!currentConversation) return

    try {
      setLoading(true)
      const [type, targetId] = parseConversationId(currentConversation.id)
      const messageList = formatMessages(arrOrderlySelectMessages, targetId, type)
      messageList.forEach((message) => {
        const dataSource = arrOrderlySelectMessages.find((messageItem) => messageItem.id === message.msgId)

        if (dataSource?.timestamp) {
          message.sendTime = dataSource.timestamp
        }
      })
      const messageObject = {
        type: "FORWARD",
        body: {
          title,
          messageList,
          type: currentConversation.type === CONVERSATION_TYPE.GROUP ? 1 : 0,
        },
      } as NormalMessageObject
      selectedTarget.forEach((target) => {
        sendMessage(target.type as CONVERSATION_TYPE, target.id as EntityId, messageObject)
      })
      updateMultipleSelectVisible(false)
    } catch (error) {
      console.log(error, "error")
    } finally {
      setLoading(false)
    }
  }

  // 逐条转发
  const handleSendMessageItemByItem = async (selectedTarget: SelectUserGroupItem[]) => {
    if (!currentConversation || !arrOrderlySelectMessages.length) return

    try {
      setLoading(true)
      await transmitMessage(
        arrOrderlySelectMessages.map((message) => ({
          ...message,
          referenceId: "",
          originFromUserId: message.fromUserId,
          fromUserId: session.userId,
        })),
        selectedTarget,
      )
      updateMultipleSelectVisible(false)
    } catch (error) {
      console.log("error", error)
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = (selectedMembers: SelectUserGroupItem[]) => {
    const forwardingMethod =
      multipleRewardType === MultipleRewardType.COMBINE ? handleSendMessageCombined : handleSendMessageItemByItem

    return forwardingMethod(selectedMembers)
  }

  return (
    <Box
      display="flex"
      height={90}
      bgcolor={"multipleSelect.bottomBar.bgcolor"}
      alignItems={"center"}
      typography={"smaller"}
      color="primary.main"
    >
      <Box
        display="flex"
        textAlign={"center"}
        alignItems={"center"}
        flex={1}
        justifyContent={"center"}
        width={0}
        height={"100%"}
      >
        <Box
          minHeight={32}
          flex={1}
          px={10}
          className="ellipsis"
          sx={{ cursor: "pointer" }}
          onClick={() => handleRewardMessage(MultipleRewardType.COMBINE)}
        >
          <Forward1Icon />
          <Box className="ellipsis" mt={4}>
            {t("合并转发")}
            {selectedCountLabel}
          </Box>
        </Box>
        <Box
          flex={1}
          px={10}
          minHeight={32}
          className="ellipsis"
          sx={{ cursor: "pointer" }}
          onClick={() => handleRewardMessage(MultipleRewardType.ITEM_BY_ITEM)}
        >
          <Forward2Icon />
          <Box className="ellipsis" mt={9}>
            {t("逐条转发")}
            {selectedCountLabel}
          </Box>
        </Box>
        {showDeleteMessage && (
          <Box
            flex={1}
            px={10}
            minHeight={32}
            className="ellipsis"
            sx={{ cursor: "pointer" }}
            onClick={handleDeleteMessage}
          >
            <DeleteIcon />
            <Box className="ellipsis" mt={5}>
              {t("删除")}
              {selectedCountLabel}
            </Box>
          </Box>
        )}
      </Box>
      <Box sx={{ cursor: "pointer", paddingLeft: 15, paddingRight: 15 }} onClick={handleCloseMultipleSelect}>
        <CloseIcon />
      </Box>
      {/* SIGN-逐条转发与合并转发 */}
      {visibleOfUserSelectModal && (
        <UserSelectModal
          type="selectMemberAndGroup"
          title={t("邀请好友对话框标题")}
          isPreCheck={true}
          isLimitMessageInterval={true}
          confirmLoading={loading}
          messageCount={isCombinedForward ? 1 : messageCount}
          onConfirm={(users) => {
            handleConfirm(
              users.map((x) => ({
                id: x.id,
                avatar: x.avatar,
                type: (x.type || "FRIEND") as CONVERSATION_TYPE,
                title: x.type === "GROUP" ? x.nickname : x.remarks || x.nickname || x.username,
              })),
            )
          }}
          onCancel={() => setVisibleOfUserSelectModal(false)}
          addonNode={
            <Box px={15} py={10} fontSize={14} color="common.foreground" bgcolor="usersSelectionModal.background">
              {`[${t(isCombinedForward ? "合并转发" : "逐条转发")}] ${title}`}
            </Box>
          }
        />
      )}
    </Box>
  )
}
