import {
  EntityIdPopup,
  FriendProfileDialogEntityIdPopup,
  GroupNoticeEntityPopup,
  IGroupChat,
  Message,
  SendFileType,
  User,
} from "~/entities"
import { EmojiRemoveProps, QuickAppURL, TranslationAccountEnum } from "~/StateManager"
import { EntityId } from "~/utils"

import { Action } from "../store"

export type EntityModeType = {
  type: number
  message: string
  userId: string
}

export type ApplyUpdate = {
  forceUpdate: boolean
  onClick?: boolean | undefined
  storeUrl: string
  updateDescription: string
  versionNumber: string
}

export type MoreEmoji = {
  isMoreEmoji: boolean
  onClick?: boolean | undefined
}
export type DetailEmo = {
  showDetail: boolean
  id: number
}
/**
 * 设置回收确认模态框状态。
 *
 * @param {EntityId} id - 模态框关联的实体ID。
 *
 * @returns {Action} 包含type和payload的action对象。
 */
export const setRecallConfirmationModal = (id: EntityId | undefined): Action => {
  return {
    type: "SET_RECALLCONFIRMATION_MODAL",
    payload: id,
  }
}

/**
 * 设置删除确认模态框状态。
 *
 * @param {EntityId} id - 模态框关联的实体ID。
 *
 * @returns {Action} 包含type和payload的action对象。
 */
export const setDeleteConfirmationModal = (id: EntityId[] | undefined): Action => {
  return {
    type: "SET_DELETECONFIRMATION_MODAL",
    payload: id,
  }
}

/**
 * 设置发送邀请对话框状态。
 *
 * @param {EntityId} id - 对话框关联的实体ID。
 *
 * @returns {Action} 包含type和payload的action对象。
 */
export const setSendInvitationDialog = (dialog: EntityIdPopup | undefined): Action => {
  return {
    type: "SEND_INVITATION_DIALOG",
    payload: dialog,
  }
}

export const setFriendProfileDialog = (dialog: FriendProfileDialogEntityIdPopup | undefined): Action => {
  return {
    type: "SET_FRIEND_PROFILE_DIALOG",
    payload: dialog,
  }
}

export const setGroupNoticeDialog = (dialog: GroupNoticeEntityPopup<IGroupChat> | undefined): Action => {
  return {
    type: "SET_GROUP_NOTICE_DIALOG",
    payload: dialog,
  }
}

export const setMessageForwardDialog = (dialog: GroupNoticeEntityPopup<Message> | undefined): Action => {
  return {
    type: "SET_MESSAGE_FORWARD_DIALOG",
    payload: dialog,
  }
}

export const setAllPopup = (): Action => {
  return {
    type: "SET_ALL_POPUP",
    payload: undefined,
  }
}
export const setSendFileConfirmationModalConversationId = (id: EntityId | undefined): Action => {
  return {
    type: "SET_SEND_FILECONFIRMATIONMODAL_CONVERSATIONID",
    payload: id,
  }
}

export const setSendFileConfirmationModal = (file?: File): Action => {
  return {
    type: "SET_SEND_FILECONFIRMATIONMODAL",
    payload: file,
  }
}

export const updateSendFileTypePopup = (type: SendFileType | undefined): Action => {
  return {
    type: "SET_UPDATE_SENDFILETYPE",
    payload: type,
  }
}
export const setMessageDetailsModal = (id: EntityId | undefined): Action => {
  return {
    type: "SET_MESSAGEDETAIL_MODAL",
    payload: id,
  }
}
export const setCollectDetailsModal = (message: Message | undefined): Action => {
  return {
    type: "SET_COLLECTDETAILS_MODAL",
    payload: message,
  }
}

export const setSystemNotificationDetailsModal = (id: EntityId | undefined): Action => {
  return {
    type: "SET_SYSTEM_NOTIFICATION_DETAILS_MODAL",
    payload: id,
  }
}
export const setForbiddenUserModal = (data?: EntityModeType): Action => {
  return {
    type: "SET_FORBIDDEN_USER_MODAL",
    payload: data,
  }
}
export const setTipsWindownModal = (data?: string): Action => {
  return {
    type: "SET_TIPS_WINDOWN_MODAL",
    payload: data,
  }
}
export const setNewSendFileConfirmationModal = (file: File | undefined): Action => {
  return {
    type: "SET_NEW_SEND_FILE_CONFIRMATION_MODAL",
    payload: file,
  }
}
// 打开翻译弹框
export const setTranslationAccountModal = (type?: TranslationAccountEnum): Action => {
  return {
    type: "SET_TRANSLATION_ACCOUNT_MODAL",
    payload: type,
  }
}

// 打开关闭翻译配置
export const setToggleTranslationConfigModal = () => {
  return {
    type: "TOGGLE_TRANSLATION_CONFIG",
  }
}

// 打开关闭更新
export const setApplyUpdateModal = (action: ApplyUpdate | undefined) => {
  return {
    type: "APPLYUPDATE_MODAL",
    payload: action,
  }
}
// 打开关闭更多表情弹框
export const setEmojiModel = (action: MoreEmoji | undefined) => {
  return {
    type: "MORE_EMOJI",
    payload: action,
  }
}
// 打开关闭表情详情页
export const showDetailemo = (action: DetailEmo | undefined) => {
  return {
    type: "SHOW_DETAIL",
    payload: action,
  }
}

export const setRemoveEmojiModal = (action: EmojiRemoveProps | undefined) => {
  return {
    type: "REMOVEEMOJI_MODAL",
    payload: action,
  }
}

export const setClearMessageModal = (action: boolean | undefined) => {
  return {
    type: "CLEARMSG_MODAL",
    payload: action,
  }
}

export const setBlackFriendModal = (action: User | undefined) => {
  return {
    type: "BLACKFRIEND_MODAL",
    payload: action,
  }
}
// 绑定账户成功后关闭弹框
export const setBindAccountModal = (action: boolean | undefined) => {
  return {
    type: "BIND_ACCOUNT_MODAL",
    payload: action,
  }
}

export const setOpenAddQuickApplicationModal = (action?: QuickAppURL) => {
  return {
    type: "OPEN_ADD_QUICK_APPLICATION_MODAL",
    payload: action,
  }
}

// 隐藏快速应用
export const setHideAddQuickApplicationModal = () => {
  return {
    type: "HIDE_ADD_QUICK_APPLICATION_MODAL",
  }
}

// 用户信息被修改提示弹框
export const setUserInfoChangeModal = (state: boolean) => {
  return {
    type: "SET_USER_INFO_CHANGE_MODAL",
    payload: state,
  }
}

// 群活跃等级弹框
export const toggleGroupActivityLevelModal = (state?: string) => {
  return {
    type: "TOGGLE_GROUP_ACTIVITY_LEVEL_MODAL",
    payload: state,
  }
}

// 打开公告列表弹框
export const setOpenGroupAnnouncementListModal = (groupId: EntityId | undefined) => {
  return {
    type: "SET_OPEN_GROUP_ANNOUNCEMENT_LIST_MODAL",
    payload: groupId,
  }
}

// 打开公告详情弹框
export const setOpenGroupNoticeDetailsModal = (noticeId: number | undefined) => {
  return {
    type: "SET_OPEN_GROUP_NOTICE_DETAILS_MODAL",
    payload: noticeId,
  }
}

// 打开弱密码提醒
export const setWeakPasswordModal = (state: boolean) => {
  return {
    type: "SET_WEAK_PASSWORD_MODAL",
    payload: state,
  }
}

// 修改密码弹窗
export const setUpdatePasswordModal = (state: boolean) => {
  return {
    type: "SET_UPDATE_PASSWORD_MODAL",
    payload: state,
  }
}

// 网络检测
export const setNetworkDetectionModal = (state: boolean) => {
  return {
    type: "SET_NETWORK_DETECTION_MODAL",
    payload: state,
  }
}
