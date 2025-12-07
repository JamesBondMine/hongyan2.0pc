import { EntityId } from "@reduxjs/toolkit"
import { useToggle } from "ahooks"
import { t } from "i18next"

import { emitUserCardDeleteEventListener } from "~/App/Panel/friendGroups/event"
import { AddFriendIconButton } from "~/App/Popup/AddFriendIconButton"
import { ConfirmationModal, IconButton } from "~/components"
import { User, UserDisableStatus } from "~/entities"
import {
  useDeleteFriend,
  useIsBlockListFriend,
  useIsMobile,
  useRawJumpToTheConversation,
  useUnsetFriendProfileDialog,
  useUnsetUsersSearchResultIds,
  useUpdateCurrentForwardCardMessage,
} from "~/hooks"
import { useUpdateShareSelectionModalVisible } from "~/hooks/globalModals/actionDispatchers"
import { CONVERSATION_TYPE } from "~/proto"
import { session } from "~/session"
import { Box, Grid } from "~/system"

import { ReactComponent as ProfileBlockStatusIcon } from "./assets/icon-block-status-failed.svg"
import { ReactComponent as ProfileChatIcon } from "./assets/icon-profile-chat.svg"
import { ReactComponent as ProfileDeleteFriendIcon } from "./assets/icon-profile-delete-friend.svg"
import { ReactComponent as ProfileShareIcon } from "./assets/icon-share.svg"

type Props = {
  friendOrUser: User
  hideDelete?: boolean
  targetId: EntityId
  isFriend: boolean
}

export function FriendActionNodes(props: Props) {
  const { friendOrUser: user, hideDelete, targetId } = props
  const updateShareSelectionModalVisible = useUpdateShareSelectionModalVisible()
  const updateCurrentForwardCardMessage = useUpdateCurrentForwardCardMessage()
  const deleteFriend = useDeleteFriend()
  const unsetUsersSearchResultIds = useUnsetUsersSearchResultIds()
  const unsetFriendProfileDialog = useUnsetFriendProfileDialog()
  const jumpToTheConversation = useRawJumpToTheConversation()
  const isMobile = useIsMobile()
  // const isBlockListFriend = useIsBlockListFriend()

  const [showModal, { setLeft: closeModal, setRight: openModal }] = useToggle(false)

  //  分享
  function handleShare() {
    updateShareSelectionModalVisible(true)
    updateCurrentForwardCardMessage({
      ext: "",
      headPicUrl: user.avatar,
      name: "",
      nickName: user.nickname,
      url: "",
      userId: user.id as string,
      userName: user.username,
    })
  }

  async function onConfirmDelete() {
    await deleteFriend(undefined, user)
    closeModal()
    unsetUsersSearchResultIds()
    unsetFriendProfileDialog()

    // 删除好友后，触发删除好友卡片事件
    emitUserCardDeleteEventListener(user)
  }

  function onChatClick() {
    unsetUsersSearchResultIds()
    unsetFriendProfileDialog()
    jumpToTheConversation({ targetId, type: CONVERSATION_TYPE.FRIEND })
  }

  if (!props.isFriend) {
    return <AddFriendIconButton friendOrUser={user} />
  }

  // if (isBlockListFriend(user.id)) {
  if (user.blocked) {
    return (
      <Grid
        container
        gap={8}
        px={30}
        py={20}
        flexWrap="nowrap"
        bgcolor="friendProfileDialog.backgroundColorBlockStatusTips"
        typography="friendProfileDialog"
      >
        <ProfileBlockStatusIcon style={{ flexShrink: 0, width: 16, height: 16 }} />
        <Grid>{t("你已将对方拉黑，无法发送消息。如需发送消息，请先将好友移除黑名单")}</Grid>
      </Grid>
    )
  }

  return (
    <Grid
      container
      gap={5}
      px={isMobile ? 10 : 30}
      pt={isMobile ? 0 : 20}
      pb={20}
      flexGrow={1}
      justifyContent="flex-end"
      flexWrap="nowrap"
    >
      {!hideDelete && (
        <IconButton
          iconColor="SECONDARY"
          iconNode={<ProfileDeleteFriendIcon />}
          onClick={openModal}
          sx={{ minWidth: 0, flex: 1 }}
        >
          <Box className="ellipsis" sx={{ flex: 1, minWidth: 0, textAlign: "left" }} title={t("删除")}>
            {t("删除")}
          </Box>
        </IconButton>
      )}
      {user.id !== session.userId && user.disableStatus !== UserDisableStatus.ACCOUNT_CANCELLATIONS && (
        <>
          <IconButton iconNode={<ProfileShareIcon />} onClick={handleShare} sx={{ minWidth: 0, flex: 1 }}>
            <Box className="ellipsis" sx={{ flex: 1, minWidth: 0, textAlign: "left" }} title={t("分享")}>
              {t("分享")}
            </Box>
          </IconButton>
          <IconButton
            iconColor="PRIMARY"
            iconNode={<ProfileChatIcon />}
            onClick={onChatClick}
            sx={{ minWidth: 0, flex: 1 }}
          >
            <Box className="ellipsis" sx={{ flex: 1, minWidth: 0, textAlign: "left" }} title={t("聊天")}>
              {t("聊天")}
            </Box>
          </IconButton>
        </>
      )}
      {showModal && (
        <ConfirmationModal
          title={t("删除联系人确认对话框标题")}
          onConfirm={onConfirmDelete}
          onCancel={closeModal}
          addBody={true}
        >
          {t("删除联系人确认对话框内容", { nickname: user.nickname })}
        </ConfirmationModal>
      )}
    </Grid>
  )
}
