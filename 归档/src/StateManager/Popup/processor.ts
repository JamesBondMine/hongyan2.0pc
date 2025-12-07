import {
  popupModule,
  QuickAppURL,
  setHideAddQuickApplicationModal,
  setOpenAddQuickApplicationModal,
  setUserInfoChangeModal,
  toggleGroupActivityLevelModal,
  setOpenGroupAnnouncementListModal,
  setOpenGroupNoticeDetailsModal,
  setWeakPasswordModal,
  setUpdatePasswordModal,
  setNetworkDetectionModal,
} from "~/StateManager"
import { EntityId } from "~/utils"

export function openQuickApplication(url?: QuickAppURL) {
  popupModule.dispatch(setOpenAddQuickApplicationModal(url))
}

// 隐藏快应用
export function hideQuickApplication() {
  popupModule.dispatch(setHideAddQuickApplicationModal())
}

// 用户信息被修改提示弹框状态修改
export function operateUserInfoChangeModal(state: boolean) {
  popupModule.dispatch(setUserInfoChangeModal(state))
}

// 用户信息被修改提示弹框状态修改
export function operateGroupActivityLevelModal(state?: string) {
  popupModule.dispatch(toggleGroupActivityLevelModal(state))
}

// 公告列表弹框：开启
export function openGroupAnnouncementListModal(groupId: EntityId) {
  popupModule.dispatch(setOpenGroupAnnouncementListModal(groupId))
}

// 公告列表弹框：关闭
export function closeGroupAnnouncementListModal() {
  popupModule.dispatch(setOpenGroupAnnouncementListModal(undefined))
}

// 公告详情弹框：开启
export function openGroupNoticeDetailsModal(noticeId: number) {
  popupModule.dispatch(setOpenGroupNoticeDetailsModal(noticeId))
}

// 公告详情弹框：关闭
export function closeGroupNoticeDetailsModal() {
  popupModule.dispatch(setOpenGroupNoticeDetailsModal(undefined))
}

// 弱密码弹窗状态修改
export function operateWeakPasswordModal(state: boolean) {
  popupModule.dispatch(setWeakPasswordModal(state))
}
// 修改密码弹窗
export function operateUpdatePasswordModal(state: boolean) {
  popupModule.dispatch(setUpdatePasswordModal(state))
}

// 网络检测
export function operateNetworkDetectionModal(state: boolean) {
  popupModule.dispatch(setNetworkDetectionModal(state))
}
