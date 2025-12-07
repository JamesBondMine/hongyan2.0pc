import { Draft } from "immer"

import { Action } from "../store"

import {
  handleApplyUpdateModal,
  handleBlackFriendModal,
  handleClearMessageModal,
  handleGroupNoticeDialog,
  handleHideAddQuickApplicationModal,
  handleMessageForwardDialog,
  handleMoreEmoticons,
  handleOpenAddQuickApplicationModal,
  handleRemoveEmojiModal,
  handleSetAllPopup,
  handleSetBindAccountModal,
  handleSetCollectDetailsModal,
  handleSetDeleteConfirmationModal,
  handleSetForbiddenUserModal,
  handleSetFriendProfileDialog,
  handleSetMessageDetailsModal,
  handleSetNewSendFileConfirmationModal,
  handleSetRecallConfirmationModal,
  handleSetSendFileConfirmationModalConversationId,
  handleSetSendInvitationDialog,
  handleSetSystemNotificationDetailsModal,
  handleSetTipsWindownModal,
  handleSetTranslationAccountModal,
  handleSetUserInfoChangeModal,
  handleToggleGroupActivityLevelModal,
  handleToggleTranslationConfig,
  handleupdateSendFileTypePopup,
  handleSetOpenGroupAnnouncementListModal,
  handleSetOpenGroupNoticeDetailsModal,
  handleSetWeakPasswordModal,
  handleSetUpdatePasswordModal,
  handleSetNetworkDetection,
  handleSetSendFileConfirmationModal,
} from "./dispatch"
import { PoupuModuleStore } from "./PopupModule"

export function popupReducer(state: Draft<PoupuModuleStore>, action: Action): void {
  switch (action.type) {
    case "SET_RECALLCONFIRMATION_MODAL":
      handleSetRecallConfirmationModal(state, action)
      break
    case "SET_DELETECONFIRMATION_MODAL":
      handleSetDeleteConfirmationModal(state, action)
      break
    case "SEND_INVITATION_DIALOG":
      handleSetSendInvitationDialog(state, action)
      break
    case "SET_FRIEND_PROFILE_DIALOG":
      handleSetFriendProfileDialog(state, action)
      break
    case "SET_GROUP_NOTICE_DIALOG":
      handleGroupNoticeDialog(state, action)
      break
    case "SET_MESSAGE_FORWARD_DIALOG":
      handleMessageForwardDialog(state, action)
      break
    case "SET_ALL_POPUP":
      handleSetAllPopup(state, action)
      break
    case "SET_SEND_FILECONFIRMATIONMODAL_CONVERSATIONID":
      handleSetSendFileConfirmationModalConversationId(state, action)
      break
    case "SET_SEND_FILECONFIRMATIONMODAL":
      handleSetSendFileConfirmationModal(state, action)
      break
    case "SET_UPDATE_SENDFILETYPE":
      handleupdateSendFileTypePopup(state, action)
      break
    case "SET_MESSAGEDETAIL_MODAL":
      handleSetMessageDetailsModal(state, action)
      break

    case "SET_COLLECTDETAILS_MODAL":
      handleSetCollectDetailsModal(state, action)
      break

    case "SET_SYSTEM_NOTIFICATION_DETAILS_MODAL":
      handleSetSystemNotificationDetailsModal(state, action)
      break
    case "SET_TIPS_WINDOWN_MODAL":
      handleSetTipsWindownModal(state, action)
      break
    case "SET_FORBIDDEN_USER_MODAL":
      handleSetForbiddenUserModal(state, action)
      break
    case "REMOVEEMOJI_MODAL":
      handleRemoveEmojiModal(state, action)
      break
    case "SET_NEW_SEND_FILE_CONFIRMATION_MODAL":
      handleSetNewSendFileConfirmationModal(state, action)
      break
    case "SET_TRANSLATION_ACCOUNT_MODAL":
      handleSetTranslationAccountModal(state, action)
      break
    case "TOGGLE_TRANSLATION_CONFIG":
      handleToggleTranslationConfig(state)
      break
    case "APPLYUPDATE_MODAL":
      handleApplyUpdateModal(state, action)
      break
    case "MORE_EMOJI":
      handleMoreEmoticons(state, action)
      break
    case "CLEARMSG_MODAL":
      handleClearMessageModal(state, action)
      break
    case "BLACKFRIEND_MODAL":
      handleBlackFriendModal(state, action)
      break
    case "BIND_ACCOUNT_MODAL":
      handleSetBindAccountModal(state, action)
      break
    case "OPEN_ADD_QUICK_APPLICATION_MODAL":
      handleOpenAddQuickApplicationModal(state, action)
      break
    case "HIDE_ADD_QUICK_APPLICATION_MODAL":
      handleHideAddQuickApplicationModal(state)
      break
    case "SET_USER_INFO_CHANGE_MODAL":
      handleSetUserInfoChangeModal(state, action)
      break
    case "TOGGLE_GROUP_ACTIVITY_LEVEL_MODAL":
      handleToggleGroupActivityLevelModal(state, action)
      break
    case "SET_OPEN_GROUP_ANNOUNCEMENT_LIST_MODAL":
      handleSetOpenGroupAnnouncementListModal(state, action)
      break
    case "SET_OPEN_GROUP_NOTICE_DETAILS_MODAL":
      handleSetOpenGroupNoticeDetailsModal(state, action)
      break
    case "SET_WEAK_PASSWORD_MODAL":
      handleSetWeakPasswordModal(state, action)
      break
    case "SET_UPDATE_PASSWORD_MODAL":
      handleSetUpdatePasswordModal(state, action)
      break
    case "SET_NETWORK_DETECTION_MODAL":
      handleSetNetworkDetection(state, action)
      break
    default:
      break
  }
}
