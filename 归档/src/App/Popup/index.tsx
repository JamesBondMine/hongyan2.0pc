import { useKeyPress } from "ahooks"
import React, { Fragment, useEffect } from "react"

import { GroupActivityLevelModal } from "~/App/Popup/GroupActivityLevelModal"
import GroupNoticeDetailsModal from "~/App/Popup/GroupAnnouncement/GroupNoticeDetailsModal"
import { AccessPasswordConfirmationModal } from "~/App/Popup/QuickApplication/AccessPasswordConfirmationModal"
import EditQuickApplicationConfirmationModal from "~/App/Popup/QuickApplication/EditQuickApplicationConfirmationModal"
import { TranslationAccountModal } from "~/App/Popup/TranslationAccountModal/TranslationAccountModal"
import { ChangePasswordModal } from "~/App/Settings/AccountSecurity/components/ChangePasswordModal"
import { MoreEmoticons } from "~/components/MoreEmoticons"
import { ShareGroupQrCodeModal } from "~/components/ShareGroupQrCodeModal"
import { ShareUsersSelectionModal } from "~/components/ShareUsersSelectionModal/ShareUsersSelectionModal"
import { useMultipleDeleteModalVisible } from "~/hooks"
import { useSendFileConfirmationModalVisible, useSendGroupQrCodeModalVisible } from "~/hooks/globalModals/getters"
import { session } from "~/session"
import {
  conversationModule,
  getCurrentConversationId,
  popupModule,
  setCurrentConversationId,
  setGroupNoticeDialog,
  setMessageDetailsModal,
  usePopupModel,
} from "~/StateManager"

import { ApplyUpdateModal } from "./ApplyUpdateModal"
import { BlockFriendConfirmationModal } from "./BlockFriendConfirmationModal"
import { ClearConfirmationModal } from "./ClearConfirmationModal"
import { CollectDetailsModal } from "./CollectDetailsModal"
import { DeleteConfirmationModal } from "./DeleteConfirmationModal"
import { ForbiddenUserModal } from "./ForbiddenUserModal"
import { FriendProfileDialog } from "./FriendProfileDialog"
import AnnouncementList from "./GroupAnnouncement/AnnouncementList"
import { MessageDetailsModal } from "./MessageDetailsModal"
import { MessageForwardDialog } from "./MessageForwardDialog"
import { MultipleDeleteConfirmationModal } from "./MultipleDeleteConfirmationModal"
import NetworkDetectionModal from "./NetworkDetectionModal"
import { RecallConfirmationModal } from "./RecallConfirmationModal"
import { RemoveEmojiModal } from "./RemoveEmojiModal"
import { NewSendFileConfirmationModal } from "./SendFileConfirmationModal/NewSendFileConfirmationModal"
import { SendFileConfirmationModal } from "./SendFileConfirmationModal/SendFileConfirmationModal"
import { SendInvitationDialog } from "./SendInvitationDialog"
import { SystemNotificationDateilModal } from "./SystemNotificationDateilModal"
import { Toasts } from "./Toasts"
import { UserInfoChangeModal } from "./UserInfoChangeModal"
import WeakPasswordTipModal from "./WeakPasswordTipModal"

/**
 *
 * @returns 弹窗节点
 */
export const Popup: React.FC = () => {
  const sendFileConfirmationModalVisible = useSendFileConfirmationModalVisible()
  const sendGroupQrCodeModalVisible = useSendGroupQrCodeModalVisible()
  const multipleDeleteModalVisible = useMultipleDeleteModalVisible()
  // {/*<VoiceOrVideoCallPopup />*/}
  const forbiddenUserModal = usePopupModel("forbiddenUserModal")
  const applyUpdateModal = usePopupModel("applyUpdateModal")
  const removeEmojiModal = usePopupModel("removeEmojiModal")
  const moreEmoticons = usePopupModel("moreEmoticons")
  const clearConfirmation = usePopupModel("clearConfirmation")
  const blackFriend = usePopupModel("blackFriend")
  const friendProfileDialog = usePopupModel("friendProfileDialog")
  const networkDetectionModal = usePopupModel("networkDetectionModal")
  const recallConfirmationModalMessageId = usePopupModel("recallConfirmationModal")
  const deleteConfirmationModalMessageIds = usePopupModel("deleteConfirmationModal")
  const sendInvitationDialog = usePopupModel("sendInvitationDialog")
  const openGroupAnnouncementListModal = usePopupModel("openGroupAnnouncementListModal")
  const openGroupNoticeDetailsModal = usePopupModel("openGroupNoticeDetailsModal")
  const weakPasswordModal = usePopupModel("weakPasswordModal")
  const updatePasswordModal = usePopupModel("updatePasswordModal")
  const messageForwardDialog = usePopupModel("messageForwardDialog")
  const sendFileConfirmationModalConversationId = usePopupModel("sendFileConfirmationModalConversationId")
  const file = usePopupModel("newSendFileConfirmationModal")
  const messageId = usePopupModel("messageDetailsModal")
  const message = usePopupModel("collectDetailsModal")
  const systemNotificationMessageId = usePopupModel("systemNotificationDetailsModal")
  // 用户信息被修改提示弹框
  const userInfoChangeModal = usePopupModel("userInfoChangeModal")
  // 群活跃等级弹框
  const groupActivityLevelModal = usePopupModel("groupActivityLevelModal")

  useEffect(() => {
    if (!session.token) {
      // 已退出登录时，关闭群公告弹窗
      popupModule.dispatch(setGroupNoticeDialog(undefined))
    }
  }, [session.token])

  useKeyPress("ESC", () => {
    // 关闭会话
    console.log("按退出, 关闭 制定东西")

    if (messageId) {
      console.log("关闭 图片/视频预览")
      popupModule.dispatch(setMessageDetailsModal(undefined))

      return
    }

    const currentConversationId = getCurrentConversationId()

    if (currentConversationId) {
      console.log("关闭 会话")
      window.globalNavigate(-1)
      conversationModule.dispatch(setCurrentConversationId(undefined))

      return
    }
  })

  return (
    <Fragment>
      {friendProfileDialog && <FriendProfileDialog />}
      {recallConfirmationModalMessageId && <RecallConfirmationModal messageId={recallConfirmationModalMessageId} />}
      {deleteConfirmationModalMessageIds && <DeleteConfirmationModal />}
      {sendInvitationDialog && <SendInvitationDialog />}
      {openGroupAnnouncementListModal && <AnnouncementList groupId={openGroupAnnouncementListModal} />}
      {openGroupNoticeDetailsModal && <GroupNoticeDetailsModal />}
      {weakPasswordModal && <WeakPasswordTipModal />}
      {updatePasswordModal && <ChangePasswordModal />}
      {networkDetectionModal && <NetworkDetectionModal isLogin />}

      {messageForwardDialog && <MessageForwardDialog />}
      <TranslationAccountModal />
      <Toasts />
      {multipleDeleteModalVisible ? <MultipleDeleteConfirmationModal /> : null}
      {sendFileConfirmationModalVisible ? <ShareUsersSelectionModal /> : null}
      {sendGroupQrCodeModalVisible ? <ShareGroupQrCodeModal /> : null}
      {sendFileConfirmationModalConversationId && <SendFileConfirmationModal />}
      {file && <NewSendFileConfirmationModal />}
      {messageId && <MessageDetailsModal messageId={messageId} />}
      {message && <CollectDetailsModal />}
      {systemNotificationMessageId && <SystemNotificationDateilModal />}
      {forbiddenUserModal && <ForbiddenUserModal data={forbiddenUserModal} />}
      {applyUpdateModal && <ApplyUpdateModal data={applyUpdateModal} />}
      {removeEmojiModal && <RemoveEmojiModal data={removeEmojiModal} />}
      {moreEmoticons && <MoreEmoticons data={moreEmoticons} />}
      {clearConfirmation && <ClearConfirmationModal />}
      {blackFriend && <BlockFriendConfirmationModal data={blackFriend} />}
      <EditQuickApplicationConfirmationModal />
      <AccessPasswordConfirmationModal />
      {userInfoChangeModal && <UserInfoChangeModal />}
      {groupActivityLevelModal && <GroupActivityLevelModal modalId={groupActivityLevelModal} />}
      {/* <VoiceOrVideoCallPopupByZego />
       <AcceptInvitationDialog />
       <MessageForwardDialog />
       <GroupAnnouncementDetailsModal />
       {sendFileConfirmationModalVisible ? <ShareUsersSelectionModal /> : null}
       {multipleDeleteModalVisible ? <MultipleDeleteConfirmationModal /> : null}
       <SystemNotificationDateilModal />
       <CollectDetailsModal /> */}
    </Fragment>
  )
}
