import { useToggle } from "ahooks"
import { useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal } from "~/components"
import { Conversation, Group, User } from "~/entities"
import { useDeleteFriend, useQuitGroup } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { Box, Grid } from "~/system"

import { DangerouslyCancelButton } from "./DangerouslyCancelButton"

/**
 * 侧边栏底部组件的属性类型。
 *
 * @typedef {Object} SideBarFooterProps
 * @property {Conversation} conversation - 当前会话。
 * @property {Group} [group] - （可选）当前群组。
 * @property {User} [friend] - （可选）当前好友。
 */
export type SideBarFooterProps = {
  onGroupMemberListClick: () => void
  conversation: Conversation
  group?: Group
  friend?: User
}

// React.FC<GroupChatSideBarProps>
/**
 * 侧边栏底部组件，用于处理删除好友或退出群聊操作。
 *
 * @param {SideBarFooterProps} props - 侧边栏底部组件的属性。
 * @returns {JSX.Element} 侧边栏底部组件的元素。
 */
export const SideBarFooter: React.FC<SideBarFooterProps> = (props: SideBarFooterProps) => {
  const { group, friend, conversation, onGroupMemberListClick } = props
  const { t } = useTranslation()
  const isOwner = group?.currentUserRole === "OWNER"

  // 退出群聊逻辑
  const [
    showQuitGroupConfirmationModal,
    { setLeft: closeQuitGroupConfirmationModal, setRight: openQuitGroupConfirmationModal },
  ] = useToggle(false)
  const quitGroup = useQuitGroup(group, conversation)
  const onGroupQuit = useCallback(async () => {
    await quitGroup()
    closeQuitGroupConfirmationModal()
  }, [quitGroup, closeQuitGroupConfirmationModal])

  // 删除好友逻辑
  const [
    showFriendDeleteConfirmationModal,
    { setLeft: closeFriendDeleteConfirmationModal, setRight: openFriendDeleteConfirmationModal },
  ] = useToggle(false)
  const deleteFriend = useDeleteFriend()
  const onFriendDeleteConfirm = useCallback(
    async () => await deleteFriend(conversation, friend),
    [conversation, deleteFriend, friend],
  )

  // 群主和其他人的 退出群主 的弹窗区分
  const dialogElement = useMemo(() => {
    if (showQuitGroupConfirmationModal) {
      return isOwner ? (
        <ConfirmationModal
          confirmText={t("移交群主")}
          onCancel={closeQuitGroupConfirmationModal}
          onConfirm={onGroupMemberListClick}
        >
          <Grid flexDirection="column" display="flex" alignItems="center">
            <Box fontSize={20}>{t("请转移群主权限")}</Box>
            <Box mt={15} mb={10}>
              {t("您是当前群聊的群主")},
            </Box>
            <Box>{t("需移交群主权限后才可操作退群")}</Box>
          </Grid>
        </ConfirmationModal>
      ) : (
        <ConfirmationModal title={t("退出群聊")} onConfirm={onGroupQuit} onCancel={closeQuitGroupConfirmationModal}>
          {t("退出群聊确认对话框标题")}
        </ConfirmationModal>
      )
    }

    return null
  }, [closeQuitGroupConfirmationModal, isOwner, onGroupMemberListClick, onGroupQuit, showQuitGroupConfirmationModal, t])

  // 根据会话类型返回对应的 UI 组件
  if (conversation.type === CONVERSATION_TYPE.FRIEND) {
    return (
      <>
        {/* 危险操作按钮 */}
        <DangerouslyCancelButton sx={{ fontSize: 14 }} onClick={openFriendDeleteConfirmationModal}>
          <Box>{t("删除好友")}</Box>
        </DangerouslyCancelButton>
        {showFriendDeleteConfirmationModal && (
          <ConfirmationModal
            title={t("删除联系人确认对话框标题")}
            onConfirm={onFriendDeleteConfirm}
            onCancel={closeFriendDeleteConfirmationModal}
          >
            {t("删除联系人确认对话框内容", { nickname: friend?.nickname })}
          </ConfirmationModal>
        )}
      </>
    )
  }

  return (
    <>
      {/* 危险操作按钮 */}
      <DangerouslyCancelButton sx={{ fontSize: 14 }} onClick={openQuitGroupConfirmationModal}>
        <Box>{t("退出群聊")}</Box>
      </DangerouslyCancelButton>
      {dialogElement}
    </>
  )
}
