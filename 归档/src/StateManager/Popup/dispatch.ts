import { Draft } from "immer"

import { EntityId } from "~/utils"

import { Action } from "../store"

import { PoupuModuleStore } from "./PopupModule"

/**
 * 处理设置回收确认模态框的操作。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的可变引用。
 * @param {Action} action - 包含type和payload的action对象。
 *
 * @returns {void}
 */
export const handleSetRecallConfirmationModal = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.recallConfirmationModal = action.payload
}

/**
 * 处理设置删除确认模态框的操作。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的可变引用。
 * @param {Action} action - 包含type和payload的action对象。
 *
 * @returns {void}
 */
export const handleSetDeleteConfirmationModal = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.deleteConfirmationModal = action.payload
}

/**
 * 处理设置发送邀请对话框状态的函数。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的草稿。
 * @param {Action} action - 包含新状态的操作。
 */
export const handleSetSendInvitationDialog = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.sendInvitationDialog = action.payload
}

/**
 * 处理设置好友资料对话框状态的函数。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的草稿。
 * @param {Action} action - 包含新状态的操作。
 */
export const handleSetFriendProfileDialog = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.friendProfileDialog = action.payload
}

/**
 * 处理设置群公告框状态的函数。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的草稿。
 * @param {Action} action - 包含新状态的操作。
 */
export const handleGroupNoticeDialog = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.groupNoticeDialog = action.payload
}

/**
 * 处理设置消息转发框状态的函数。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的草稿。
 * @param {Action} action - 包含新状态的操作。
 */
export const handleMessageForwardDialog = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.messageForwardDialog = action.payload
}

/**
 * 处理设置所有弹出窗口的状态为指定值的函数。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的草稿。
 * @param {Action} action - 包含新状态的操作。
 */
export const handleSetAllPopup = (state: Draft<PoupuModuleStore>, action: Action): void => {
  const newValue = action.payload

  state.deleteConfirmationModal = newValue
  state.friendProfileDialog = newValue
  state.recallConfirmationModal = newValue
  state.sendInvitationDialog = newValue
  state.groupNoticeDialog = newValue
  state.messageForwardDialog = newValue
  state.translationConfigModal = newValue
}

/**
 * 处理设置发送文件框状态的函数。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的草稿。
 * @param {Action} action - 包含新状态的操作。
 */
export const handleSetSendFileConfirmationModalConversationId = (
  state: Draft<PoupuModuleStore>,
  action: Action,
): void => {
  state.sendFileConfirmationModalConversationId = action.payload
}

export const handleSetSendFileConfirmationModal = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.sendFileConfirmationModal = action.payload
}

/**
 * 处理设置发送文件框的文件类型的函数。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的草稿。
 * @param {Action} action - 包含新状态的操作。
 */
export const handleupdateSendFileTypePopup = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.sendFileType = action.payload
}

/**
 * 处理设置图片/视频预览框的函数。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的草稿。
 * @param {Action} action - 包含新状态的操作。
 */
export const handleSetMessageDetailsModal = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.messageDetailsModal = action.payload
}

/**
 * 处理设置收藏模块图片/视频预览框的函数。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的草稿。
 * @param {Action} action - 包含新状态的操作。
 */
export const handleSetCollectDetailsModal = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.collectDetailsModal = action.payload
}

/**
 * 处理系统公告预览框的函数。
 *
 * @param {Draft<PoupuModuleStore>} state - 当前状态的草稿。
 * @param {Action} action - 包含新状态的操作。
 */
export const handleSetSystemNotificationDetailsModal = (state: Draft<PoupuModuleStore>, action: Action): void => {
  state.systemNotificationDetailsModal = action.payload
}

export const handleSetForbiddenUserModal = (state: Draft<PoupuModuleStore>, action: Action): void => {
  let stateKey: keyof Draft<PoupuModuleStore>
  for (stateKey in state) {
    if (stateKey === "forbiddenUserModal") {
      state[stateKey] = action.payload
    } else {
      state[stateKey] = undefined
    }
  }
}

export const handleSetNewSendFileConfirmationModal = (state: Draft<PoupuModuleStore>, action: Action) => {
  state.newSendFileConfirmationModal = action.payload
}
export const handleSetTipsWindownModal = (state: Draft<PoupuModuleStore>, action: Action) => {
  state.getGroupStatusModal = action.payload
}
export const handleSetTranslationAccountModal = (state: Draft<PoupuModuleStore>, action: Action) => {
  state.translationAccountModal = action.payload
}

export const handleToggleTranslationConfig = (state: Draft<PoupuModuleStore>) => {
  state.translationConfigModal = !state.translationConfigModal
}

export const handleApplyUpdateModal = (state: Draft<PoupuModuleStore>, action: Action) => {
  state.applyUpdateModal = action.payload
}
export const handleMoreEmoticons = (state: Draft<PoupuModuleStore>, action: Action) => {
  state.moreEmoticons = action.payload
}

export const handleRemoveEmojiModal = (state: Draft<PoupuModuleStore>, action: Action) => {
  state.removeEmojiModal = action.payload
}

export const handleClearMessageModal = (state: Draft<PoupuModuleStore>, action: Action) => {
  state.clearConfirmation = action.payload
}

export const handleBlackFriendModal = (state: Draft<PoupuModuleStore>, action: Action) => {
  state.blackFriend = action.payload
}
export const handleSetBindAccountModal = (state: Draft<PoupuModuleStore>, action: Action) => {
  state.bindAccountSuccessModal = action.payload
}
// 打开快应用
export const handleOpenAddQuickApplicationModal = (state: Draft<PoupuModuleStore>, action: Action) => {
  if (!action.payload) {
    state.openQuickApplicationUrl = undefined

    return
  }

  if (state.openQuickApplicationUrl && state.openQuickApplicationUrl.url === action.payload.url) {
    state.openQuickApplicationUrl = { ...state.openQuickApplicationUrl, isShow: true }
  } else {
    state.openQuickApplicationUrl = action.payload
  }
}

// 暂时隐藏快应用
export const handleHideAddQuickApplicationModal = (state: Draft<PoupuModuleStore>) => {
  if (state.openQuickApplicationUrl) {
    state.openQuickApplicationUrl = { ...state.openQuickApplicationUrl, isShow: false }
  }
}

// 用户信息被修改提示弹框
export const handleSetUserInfoChangeModal = (state: Draft<PoupuModuleStore>, action: Action<boolean>) => {
  if (!action.payload) {
    state.userInfoChangeModal = false

    return
  }

  state.userInfoChangeModal = action.payload
}

// 群活跃等级弹框
export const handleToggleGroupActivityLevelModal = (state: Draft<PoupuModuleStore>, action: Action<string>) => {
  state.groupActivityLevelModal = action.payload
}

// 公告列表弹框
export const handleSetOpenGroupAnnouncementListModal = (state: Draft<PoupuModuleStore>, action: Action<EntityId>) => {
  state.openGroupAnnouncementListModal = action.payload
}

// 公告详情弹框
export const handleSetOpenGroupNoticeDetailsModal = (state: Draft<PoupuModuleStore>, action: Action<number>) => {
  state.openGroupNoticeDetailsModal = action.payload
}

// 弱密码弹框
export const handleSetWeakPasswordModal = (state: Draft<PoupuModuleStore>, action: Action<boolean>) => {
  state.weakPasswordModal = action.payload
}

// 修改密码弹窗
export const handleSetUpdatePasswordModal = (state: Draft<PoupuModuleStore>, action: Action<boolean>) => {
  state.updatePasswordModal = action.payload
}

// 网络检测
export const handleSetNetworkDetection = (state: Draft<PoupuModuleStore>, action: Action<boolean>) => {
  state.networkDetectionModal = action.payload
}
