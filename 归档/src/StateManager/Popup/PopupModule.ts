import { Draft } from "immer"
import { useCallback, useEffect, useState } from "react"

import {
  EntityIdPopup,
  FriendProfileDialogEntityIdPopup,
  Group,
  GroupNoticeEntityPopup,
  Message,
  MessageForwardEntityDialog,
  SendFileType,
  User,
} from "~/entities"
import { ApplyUpdate } from "~/StateManager"
import { EntityId } from "~/utils"

import { Action, Store } from "../store"

import { EntityModeType, MoreEmoji } from "./actions"
import { popupReducer } from "./reducer"

// "tips"｜"logIn"｜"register";
export enum TranslationAccountEnum {
  Tips, // 提示
  LogIn, // 登陆
  Register, // 注册
  Layer, // 翻译余额不足
}

export type EmojiRemoveProps = {
  idList: number[]
  userUid: string
  isSuccessDelete?: boolean
}

export type QuickAppURL = {
  url?: string
  isShow?: boolean
  // 来源方式
  sourceType?: string
  // 来源id
  sourceId?: string
}
/**
 * PoupuModule 模块的状态类型定义
 */
export type PoupuModuleStore = {
  recallConfirmationModal?: EntityId
  deleteConfirmationModal?: EntityId[]
  sendInvitationDialog?: EntityIdPopup
  friendProfileDialog?: FriendProfileDialogEntityIdPopup
  groupNoticeDialog?: GroupNoticeEntityPopup<Group>
  // 打开公告列表
  openGroupAnnouncementListModal?: EntityId
  // 查看公告详情公告id
  openGroupNoticeDetailsModal?: number
  messageForwardDialog?: MessageForwardEntityDialog<Message>
  //发送文件框ID
  sendFileConfirmationModalConversationId?: EntityId
  sendFileConfirmationModal?: File
  newSendFileConfirmationModal?: File
  //发送文件框的当前文件类型
  sendFileType?: SendFileType
  //预览视频图片的框
  messageDetailsModal?: EntityId
  collectDetailsModal?: Message
  systemNotificationDetailsModal?: EntityId
  forbiddenUserModal?: EntityModeType
  translationAccountModal?: TranslationAccountEnum // 翻译账户登陆注册
  // 会话中 翻译配置开启关闭
  translationConfigModal?: boolean
  getGroupStatusModal?: string
  applyUpdateModal?: ApplyUpdate
  removeEmojiModal?: EmojiRemoveProps
  moreEmoticons?: MoreEmoji
  clearConfirmation?: any
  blackFriend?: User
  bindAccountSuccessModal?: boolean
  // 打开快应用URL
  openQuickApplicationUrl?: QuickAppURL
  // 用户信息被修改提示弹框
  userInfoChangeModal: boolean
  // 群活跃等级分数
  groupActivityLevelModal?: string
  // 弱密码弹窗
  weakPasswordModal?: boolean
  // 修改密码弹窗
  updatePasswordModal?: boolean
  // 网络检测
  networkDetectionModal?: boolean
}

export class PoupuModule {
  private store: Store<PoupuModuleStore>

  constructor() {
    // 初始化 PopupModuleStore 的 store
    this.store = new Store<PoupuModuleStore>(
      {
        recallConfirmationModal: undefined,
        deleteConfirmationModal: undefined,
        sendInvitationDialog: undefined,
        groupNoticeDialog: undefined,
        messageForwardDialog: undefined,
        sendFileConfirmationModalConversationId: undefined,
        newSendFileConfirmationModal: undefined,
        sendFileType: undefined,
        messageDetailsModal: undefined,
        collectDetailsModal: undefined,
        systemNotificationDetailsModal: undefined,
        forbiddenUserModal: undefined,
        translationAccountModal: undefined,
        applyUpdateModal: undefined,
        removeEmojiModal: undefined,
        getGroupStatusModal: "NORMAL",
        moreEmoticons: undefined,
        clearConfirmation: undefined,
        blackFriend: undefined,
        bindAccountSuccessModal: false,
        userInfoChangeModal: false,
      },
      this.reducer,
    )
  }

  /**
   * reducer 函数，处理不同的 action 类型
   */
  private reducer(state: Draft<PoupuModuleStore>, action: Action): void {
    popupReducer(state, action)
  }

  /**
   * 获取当前状态
   */
  getState(): PoupuModuleStore {
    return this.store.getState()
  }

  /**
   * 订阅状态变化
   */
  subscribe(listener: (state: PoupuModuleStore) => void): () => void {
    return this.store.subscribe(listener)
  }

  /**
   * 分发 action
   */
  dispatch(action: Action): void {
    this.store.dispatch(action)
  }
}

/**
 * PoupuModule 模块的实例
 */
export const popupModule = new PoupuModule()

export const usePopupModel = <T extends keyof PoupuModuleStore>(name: T): PoupuModuleStore[T] => {
  usePopupModule(name)

  return popupModule.getState()[name]
}

export const usePopupModule = <T extends keyof PoupuModuleStore>(name: T): PoupuModuleStore[T] => {
  const [, setUpdate] = useState(0)

  const update = useCallback(() => {
    setUpdate((prevUpdate) => prevUpdate + 1)
  }, [])

  useEffect(() => {
    const unsubscribe = popupModule.subscribe(update)

    return () => {
      unsubscribe()
    }
  }, [update])

  return popupModule.getState()[name]
}
