import { EntityId } from "@reduxjs/toolkit"
import { useToggle } from "ahooks"
import React, { useCallback, useState } from "react"
import { useTranslation } from "react-i18next"

import { MessageOperationsGroup } from "~/App/View/ChatSideBar/MessageOperationsGroup"
import { MembersGrid, MenuItem, UserSelectModal } from "~/components"
import { Conversation, User, UserDisableStatus } from "~/entities"
import { useFetchGroups, useFlashToast, useGetUserById, useGetUserDisplayName } from "~/hooks"
import { groups } from "~/services"
import { isShowErrorMessage } from "~/utils/service"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

export type FriendChatSideBarProps = {
  doNotDisturbRunLoading: boolean
  stickToTopRunLoading: boolean
  friendDoNotDisturbed: boolean
  friendStickToTop: boolean
  currentConversation: Conversation
  onDoNotDisturbChange: (event: React.ChangeEvent<HTMLInputElement>) => void
  onStickToTopChange: (event: React.ChangeEvent<HTMLInputElement>) => void
  onClearMessage: () => void
}
export const FriendChatSideBar: React.FC<FriendChatSideBarProps> = ({
  friendDoNotDisturbed,
  friendStickToTop,
  stickToTopRunLoading,
  doNotDisturbRunLoading,
  currentConversation,
  onDoNotDisturbChange,
  onStickToTopChange,
  onClearMessage,
}) => {
  // const currentConversation = useConversationByRouteParams()
  const getUserDisplayName = useGetUserDisplayName()
  // 从角色中判断 是否允许创建群聊
  const { roleConfig: createGroup } = useCurrentRoleConfigById("createGroup")

  // 创建群组
  const [showCreateGroupModal, { setLeft: closeCreateGroupModal, setRight: openCreateGroupModal }] = useToggle(false)
  const flashToast = useFlashToast()
  const { t } = useTranslation()
  const fetchGroups = useFetchGroups()

  const [confirmLoading, setConfirmLoading] = useState(false)

  // 更新群组信息
  const onCreateGroup = useCallback(
    async (users: Array<User & { targetId?: string }>) => {
      setConfirmLoading(true)
      try {
        await groups.createGroup(
          users.map((item) => {
            return {
              nickname: item.nickname,
              id: item.targetId || (item.id as string),
            }
          }),
        )
        // 创建群组后，拉取增量数据
        await fetchGroups()

        closeCreateGroupModal()
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
      setConfirmLoading(false)
    },
    [closeCreateGroupModal, flashToast],
  )

  const friend = useGetUserById(currentConversation?.targetId)

  return (
    <>
      <MenuItem width="100%" gap={12} color="common.foreground" typography="common" overflow={"hidden"}>
        <MembersGrid
          members={[
            {
              id: friend?.id as EntityId,
              avatar: friend?.avatar as string,
              title: getUserDisplayName(friend),
              disableStatus: friend?.disableStatus,
              roleId: friend?.roleId,
            },
          ]}
          onAdd={
            friend?.disableStatus !== UserDisableStatus.ACCOUNT_CANCELLATIONS && Boolean(createGroup?.configValue)
              ? openCreateGroupModal
              : undefined
          }
          rowGap={12}
          columnGap={20}
        />
        {showCreateGroupModal && (
          <UserSelectModal
            type="selectMember"
            title={t("邀请好友对话框标题")}
            confirmLoading={confirmLoading}
            maxCount={500}
            onConfirm={onCreateGroup}
            defaultSelect={friend ? [friend] : []}
            onCancel={closeCreateGroupModal}
          />
        )}
      </MenuItem>

      <MessageOperationsGroup
        onDoNotDisturbChange={onDoNotDisturbChange}
        onStickToTopChange={onStickToTopChange}
        doNotDisturbed={friendDoNotDisturbed}
        doNotDisturbRunLoading={doNotDisturbRunLoading}
        stickToToped={friendStickToTop}
        stickToTopRunLoading={stickToTopRunLoading}
        currentConversation={currentConversation}
        onClearMessage={onClearMessage}
      />
    </>
  )
}
