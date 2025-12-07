import { DEFAULT_FRIEND_ID } from "~/constant"
import { buildConversationId, Message, ReadStatus } from "~/entities"
import { CONVERSATION_TYPE, CONVERSATION_TYPE_LOOKUP } from "~/proto/consts"
import { MESSAGE_STATUS } from "~/services/java/biz-sdk/MessageService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import {
  addUser,
  fetchUser,
  getCurrentConversationId,
  groupDeleteFromUsersMessage,
  groupModule,
  loadGroupings,
  messagesModule,
  MessageTranslateConfig,
  updateConversationDB,
  updateGroup,
  updateMessage,
  updateUser,
  userModule,
} from "~/StateManager"
import { deleteMessageDBByConversationIdAndFromUserId } from "~/StateManager/Init/loadMessage"
import { useFriendGroupStore } from "~/stores/friendGroups"
import type { EntityId } from "~/utils"
import { customDispatchEvent, customEvents } from "~/utils"
import { createPaymentNoticeConversation, setConversationLatestMessage } from "~/utils/conversations"
import { delayLogReport, handleReportLog, LOG_TYPE } from "~/utils/logUpload"
import { getRoleConfig } from "~/utils/userRoleConfig"

import {
  FriendLineStatus,
  IMServerMessage,
  IMServerMessage_ServerMsgType,
  ScheduleDeleteMessage,
  SynchroMessage,
  SynchroType,
  UserAccountClose,
} from "./im_message"
import { parseCustomEvent } from "./parseCustomEvent"
import { parseGroupEvent } from "./parseGroupEvent"
import type { CustomEvent, GroupEvent, ServerEventHandler } from "./types"

export type UpdateTranslateConfig = {
  channel: string
  channelName: string
  dialogId: string
  level: number
  targetLang: string
  targetLangName?: string
  translateSwitch: number
  id?: EntityId
}

/**
 * 发送消息错误原因
 */
export type SendMessageErrorReason = "NOT_FRIEND" | "IN_BLOCKLIST" // 接收方不是好友 || 存在黑名单

/**
 * 发送消息错误
 */
export type SendMessageError = {
  // 发送消息错误原因
  reason: SendMessageErrorReason
  // 消息 ID
  messageId: EntityId
  // 拉黑类型，true代表本人拉黑，false代表对方拉黑
  isIBlockMessage?: boolean
  // 消息失败目标会话id
  targetId?: string
}

/**
 * 消息已读回执
 */
export type MessageReadResponse = {
  // 消息 ID
  messageId: EntityId
  // 消息已读状态
  readStatus: ReadStatus
  // 客户端 产生的id
  cMsgId?: string
}

/**
 * 封禁用户
 */
export type ForbiddenUser = {
  // 用户 ID
  userId: EntityId

  // 封禁类型 1 = 账号；2 = IP；3 = 设备
  type: number
  // 封禁信息
  message: string
}

/**
 * GroupPrivate类型定义了一个包含私有群组详细信息的对象结构。
 *
 * @typedef {Object} GroupPrivate
 * @property {string} reason - 表示与群组私有状态相关的原因描述。
 * @property {number} status - 1 打开; 2 关闭。
 * @property {EntityId} operatorId - 表示执行操作的操作者实体的标识符（例如，用户ID或管理员ID）。
 * @property {EntityId} groupId - 表示私有群组的唯一标识符。
 */

export type GroupPrivate = {
  reason: string
  status: number
  operatorId: EntityId
  groupId: EntityId
}

/**
 * 服务器消息事件 handlers
 */
export type ServerMessageEventHandlers = {
  // 收到群组事件，由群组相关事件触发
  onGroupEvent?: ServerEventHandler<GroupEvent>
  // 接受邀请事件，当对方接受了当前用户发出的邀请时触发
  onInvitationAccepted?: ServerEventHandler<{ friendId: string; isAccepted?: boolean }>
  // 收到邀请事件，当前用户接收到了其他用户发来的好友邀请时触发
  onInvitationReceived?: ServerEventHandler<{ hashKey: string }>
  // 消息已读回执事件，当前用户发送消息被其他用户已读时触发
  onMessageRead?: ServerEventHandler<MessageReadResponse>
  // 发送消息错误事件，当前用户发送消息失败时触发
  onSendMessageError?: ServerEventHandler<SendMessageError>
  // 自定义事件
  onCustomEvent?: ServerEventHandler<CustomEvent>
  onUpdateMessageRead?: ServerEventHandler<{ messageId: EntityId; conversationId?: EntityId }>
  // 更新备注事件
  onUpdateRemarks?: ServerEventHandler<SynchroMessage>
  // 清除所有消息未读数
  onClearAllUnReadNum?: ServerEventHandler
  // 更新用户在线状态
  onUpdateonLineStatus?: ServerEventHandler<FriendLineStatus>
  // 更新用户账号状态, TODO: 目前为已注销
  onUpdateAccountStatus?: ServerEventHandler<UserAccountClose>
  //更新分组中 用户更换分组
  onUserGroupingUserEvent?: ServerEventHandler<{ uguUserUid: string; uguUgUuid: string }>

  onForbiddenUser?: ServerEventHandler<ForbiddenUser>

  onGroupPrivate?: ServerEventHandler<GroupPrivate>
  onUpdateTranslateConfig?: ServerEventHandler<MessageTranslateConfig>
  // 更新用户角色配置
  onUpdateUserRoleConfig?: ServerEventHandler
  onClearMessageConfig?: ServerEventHandler<ScheduleDeleteMessage>
}

/**
 * 分发服务器消息事件
 *
 * @param handlers 服务器消息事件 handlers
 * @param serverMessage 反序列化后的服务器消息
 */
export const dispatchServerMessageEvents = (handlers: ServerMessageEventHandlers, serverMessage: IMServerMessage) => {
  const {
    onGroupEvent,
    onInvitationAccepted,
    onInvitationReceived,
    onUpdateUserRoleConfig,
    onMessageRead,
    onSendMessageError,
    onCustomEvent,
    onUpdateMessageRead,
    onUpdateRemarks,
    onClearAllUnReadNum,
    onUpdateonLineStatus,
    onUpdateAccountStatus,
    onUserGroupingUserEvent,
    onForbiddenUser,
    onUpdateTranslateConfig,
    onClearMessageConfig,
  } = handlers
  const { sMsgType: type, messageBody: body } = serverMessage

  // 2 - 同步类消息
  if (type === IMServerMessage_ServerMsgType.SynchroMessage && body.oneofKind === "synchroMessage") {
    const { cType, sessionId, status } = body.synchroMessage
    const conversationType = CONVERSATION_TYPE_LOOKUP[cType]

    // 同步置顶
    if (body.synchroMessage.synchroType === SynchroType.SessionTop) {
      if (conversationType) {
        const conversationId = buildConversationId(conversationType, sessionId)
        updateConversationDB(conversationId, { pinnedTime: Date.now() })
      }

      return
    }

    // 同步取消置顶
    if (body.synchroMessage.synchroType === SynchroType.SessionUnTop) {
      if (conversationType) {
        const conversationId = buildConversationId(conversationType, sessionId)
        updateConversationDB(conversationId, { pinnedTime: 0 })
      }

      return
    }

    // 同步用户备注
    if (body.synchroMessage.synchroType === SynchroType.FriendRemarks) {
      // 更新好友信息 - 好友信息新增拼音搜索，推送信息不包含此内容，需要手动获取用户信息，并同步到本地
      fetchUser(sessionId, true)
        .then((userInfo) => {
          const conversationId = buildConversationId(CONVERSATION_TYPE.FRIEND, sessionId)
          updateConversationDB(conversationId, { remarks: userInfo.remarks, avatar: userInfo.avatar })
        })
        .catch((error) => {
          console.log(error)
        })

      return
    }

    // 同步免打扰
    if (body.synchroMessage.synchroType === SynchroType.ChatMessageFree) {
      if (conversationType) {
        const conversationId = buildConversationId(conversationType, sessionId)
        // 更新数据
        updateConversationDB(conversationId, { doNotDisturbed: status })

        if (conversationType === CONVERSATION_TYPE.FRIEND) {
          userModule.dispatch(updateUser(sessionId, { doNotDisturbed: status }))
        } else {
          groupModule.dispatch(updateGroup(sessionId, { doNotDisturbed: status }))
        }
      }

      return
    }

    // 同步会话所有未读数
    if (body.synchroMessage.synchroType === SynchroType.AllReadMessage) {
      onClearAllUnReadNum?.()

      return
    }

    // return onUpdateRemarks && onUpdateRemarks(body.synchroMessage)
    return
  }

  // 7 - 用户翻译配置上传消息
  if (
    type === IMServerMessage_ServerMsgType.UserTranslateConfigUploadMessage &&
    body.oneofKind === "userTranslateConfigUploadMessage"
  ) {
    const { translateSwitch, receiveTranslateSwitch, ...res } = body.userTranslateConfigUploadMessage

    return (
      onUpdateTranslateConfig &&
      onUpdateTranslateConfig({
        ...res,
        translateSwitch: translateSwitch === 0 ? 0 : 1,
        receiveTranslateSwitch: receiveTranslateSwitch === 0 ? 0 : 1,
        userUid: session.userId,
      })
    )
  }

  // 8 - 更新角色信息
  if (type === IMServerMessage_ServerMsgType.RoleChangeMessage) {
    getRoleConfig()

    return onUpdateUserRoleConfig && onUpdateUserRoleConfig()
  }

  // 101 - 收到邀请事件
  if (type === IMServerMessage_ServerMsgType.FriendInviteMessage && body.oneofKind === "friendInviteMessage") {
    const { hashKey } = body.friendInviteMessage

    return onInvitationReceived && onInvitationReceived({ hashKey })
  }

  // 102 - 接受邀请事件
  if (type === IMServerMessage_ServerMsgType.FriendConfirmMessage && body.oneofKind === "friendConfirmMessage") {
    const { uid, status, fUid, liveStatus } = body.friendConfirmMessage

    // 只处理通过邀请
    if (status === 1) {
      const friendId = session.userId === uid ? fUid : uid

      bizClient.friend.detailByUserUidAndFriendUserUid(friendId).then((useInfo) => {
        const {
          friendUserUID,
          userName,
          nickname,
          nicknamePinyin,
          avatar,
          msgNoPromt,
          msgTop,
          status,
          remarks,
          descRemark,
        } = useInfo

        userModule.dispatch(
          addUser(friendUserUID, {
            id: friendUserUID,
            username: userName,
            nickname,
            nicknamePinyin,
            avatar,
            doNotDisturbed: msgNoPromt === 1,
            stickToToped: msgTop === 1,
            remarks,
            description: descRemark,
            status,
            onlineStatus: liveStatus === 1,
          }),
        )
      })
    }

    return

    // return onInvitationAccepted && onInvitationAccepted({ friendId: uid, isAccepted: true })
  }

  // 105 - 发送消息错误事件 / 接收方不是好友
  if (type === IMServerMessage_ServerMsgType.NullFriendMessage && body.oneofKind === "friendMessage") {
    const { msgId: messageId } = body.friendMessage
    // 上报日志
    delayLogReport(
      "发送消息错误事件 / 接收方不是好友",
      { attachContent: "105 -发送消息错误事件 / 接收方不是好友", serverMessage },
      LOG_TYPE.SHORT_CONNECT,
    )

    return (
      onSendMessageError &&
      onSendMessageError({
        reason: "NOT_FRIEND",
        messageId,
      })
    )
  }

  // 106 - 发送消息错误事件 / 存在黑名单
  if (type === IMServerMessage_ServerMsgType.BlackFriendMessage && body.oneofKind === "friendBlackMessage") {
    const { msgId: messageId, type, fUid } = body.friendBlackMessage
    // 上报日志
    delayLogReport(
      "发送消息错误事件 / 存在黑名单",
      { attachContent: "106 - 发送消息错误事件 / 存在黑名单", serverMessage },
      LOG_TYPE.SHORT_CONNECT,
    )

    return (
      onSendMessageError &&
      onSendMessageError({
        reason: "IN_BLOCKLIST",
        messageId,
        isIBlockMessage: type === 1,
        targetId: fUid,
      })
    )
  }

  // 232 - 定时删除消息推送 该消息转发给对方 或者是 群内成员
  if (
    type === IMServerMessage_ServerMsgType.ScheduleDeleteMessage &&
    body.oneofKind === "scheduleDeleteMessage" &&
    body.scheduleDeleteMessage.chatType === 0
  ) {
    return onClearMessageConfig && onClearMessageConfig(body.scheduleDeleteMessage)
  }

  // 239 - 管理后台修改群消息通知
  if (
    type === IMServerMessage_ServerMsgType.UpdateGroupInformStatusForAdminSystem &&
    body.oneofKind === "groupStatusMessage"
  ) {
    const { gid: groupId, status } = body.groupStatusMessage
    groupModule.dispatch(updateGroup(groupId, { groupInformStatus: status }))

    return
  }

  // 240 - 群关闭搜索用户消息
  if (
    type === IMServerMessage_ServerMsgType.GroupCloseSearchUserMessage &&
    body.oneofKind === "groupCloseSearchUserMessage"
  ) {
    const { gId: groupId, closeSearchUser } = body.groupCloseSearchUserMessage
    groupModule.dispatch(updateGroup(groupId, { closeSearchUser }))

    return
  }

  // 处理群组事件
  const groupEvent = parseGroupEvent(serverMessage)

  if (groupEvent) {
    return onGroupEvent && onGroupEvent(groupEvent)
  }

  // 处理自定义事件，主要用来做音视频事件处理
  const customEvent = parseCustomEvent(serverMessage)

  if (customEvent) {
    return onCustomEvent && onCustomEvent(customEvent)
  }

  // 500 - 封禁用户通知
  if (type === IMServerMessage_ServerMsgType.UserForcedOffline && body.oneofKind === "userForcedOffline") {
    const { type, uid: userId, message } = body.userForcedOffline

    return onForbiddenUser && onForbiddenUser({ type, userId, message })
  }

  // 502 - 用户上线、离线
  if (type === IMServerMessage_ServerMsgType.FriendLineStatus && body.oneofKind === "friendLineStatus") {
    return onUpdateonLineStatus && onUpdateonLineStatus(body.friendLineStatus)
  }

  // 503 - 本地时间校准
  // if (type === IMServerMessage_ServerMsgType.ChatMessageError && body.oneofKind === "chatMessageError") {
  //   console.log(body, "body")
  // }

  // 505 - 消息已读回执事件
  if (type === IMServerMessage_ServerMsgType.MsgHaveReadMessage && body.oneofKind === "msgHaveReadMessage") {
    const { msgId: messageId, read, total, cMsgId } = body.msgHaveReadMessage

    console.log("消息已读回执事件", body.msgHaveReadMessage)

    return (
      onMessageRead &&
      onMessageRead({
        messageId,
        cMsgId,
        readStatus: {
          read,
          total,
        },
      })
    )
  }

  // 506 - 更新消息的已读数事件
  if (type === IMServerMessage_ServerMsgType.UpdateMsgReads && body.oneofKind === "updateMsgReads") {
    const { msgId: messageId, chatType } = body.updateMsgReads
    const conversationType = CONVERSATION_TYPE_LOOKUP[chatType]
    const conversationId = conversationType && buildConversationId(conversationType, serverMessage.from)
    // console.log("添加消息已读处理", body.updateMsgReads)

    // TODO: 添加消息已读处理
    return onUpdateMessageRead && onUpdateMessageRead({ messageId, conversationId })
  }

  // 507 - 用户账号状态,已注销
  if (type === IMServerMessage_ServerMsgType.UserAccountClose && body.oneofKind === "userAccountClose") {
    return onUpdateAccountStatus && onUpdateAccountStatus(body.userAccountClose)
  }

  // 509 - 发起分组更新事件
  if (type === IMServerMessage_ServerMsgType.UserGroupsEventMessage && body.oneofKind === "userGroupsEventMessage") {
    const { operate, ugUuid, ugName, ugOrder } = body.userGroupsEventMessage
    switch (operate) {
      // 删除
      case -1: {
        useFriendGroupStore.getState().deleteFriendGroup(ugUuid)

        return
      }
      // 新增
      case 1: {
        loadGroupings().then(() => {
          useFriendGroupStore.getState().initFriendGroups()
        })

        return
      }
      //修改
      case 2: {
        if (ugOrder === 0) {
          useFriendGroupStore.getState().updateFriendGroupName({ id: ugUuid, name: ugName })
        } else {
          loadGroupings().then(() => {
            useFriendGroupStore.getState().initFriendGroups()
          })
        }

        return
      }
      default: {
        console.log("分组操作,未知操作类型", body.userGroupsEventMessage)

        return
      }
    }
  }

  // 510 - 分组用户管理消息
  if (
    type === IMServerMessage_ServerMsgType.UserGroupUserEventMessage &&
    body.oneofKind === "userGroupUserEventMessage"
  ) {
    const { uguUserUid, uguUgUuid } = body.userGroupUserEventMessage

    return onUserGroupingUserEvent && onUserGroupingUserEvent({ uguUserUid, uguUgUuid })
  }

  // 511 - 操作指令发送
  if (type === IMServerMessage_ServerMsgType.UserOperationStatus && body.oneofKind === "userOperationStatus") {
    // operationType - '1'：日志上报 status - 1：开启 2：关闭
    const { status, operationType } = body.userOperationStatus

    // 日志主动上报
    if (operationType === "1" && status === 1) {
      handleReportLog()
    }

    return
  }

  // 512 - 标为未读状态变更
  if (
    type === IMServerMessage_ServerMsgType.DialogReadTagChangeEventMessage &&
    body.oneofKind === "dialogReadTagChangeEventMessage"
  ) {
    // chatType:会话类型；readTag:未读状态（0正常状态 1标为未读状态）；peerUid：会话Id
    const { chatType, readTag, peerUid } = body.dialogReadTagChangeEventMessage
    const conversationType = CONVERSATION_TYPE_LOOKUP[chatType] || CONVERSATION_TYPE.FRIEND
    const conversationId = buildConversationId(conversationType, peerUid)

    // 更新数据
    const properties: { readTag: number; unreadCount?: number } = { readTag }

    if (!readTag) {
      properties.unreadCount = 0
    }

    // 更新会话
    updateConversationDB(conversationId, properties)

    return
  }

  // 513 - 支付通知消息
  if (
    session.isShowWallet &&
    type === IMServerMessage_ServerMsgType.PaymentNoticeMessage &&
    body.oneofKind === "paymentNoticeMessage"
  ) {
    // 创建会话
    createPaymentNoticeConversation({ latestMessageTimestamp: serverMessage.sendTime }).then((res) => {
      if (!res) return

      // 组装消息
      const conversationId = buildConversationId(CONVERSATION_TYPE.FRIEND, DEFAULT_FRIEND_ID.PAYMENT_NOTICE)
      const otherUserId = session.userId === serverMessage.from ? serverMessage.to : serverMessage.from
      const paymentNoticeMessage: Message = {
        recallStatus: MESSAGE_STATUS.NORMAL,
        ackMsgId: serverMessage.sMsgId,
        id: serverMessage.sMsgId,
        conversationId,
        fromUserId: serverMessage.from,
        targetId: otherUserId,
        referenceId: "",
        timestamp: serverMessage.sendTime,
        conversationType: CONVERSATION_TYPE.FRIEND,
        senderName: serverMessage.nick,
        senderAvatar: serverMessage.icon,
        type: "PAYMENT_NOTICE",
        body: body.paymentNoticeMessage,
      }
      // 更新会话最后一条消息
      setConversationLatestMessage(paymentNoticeMessage)
      // 更新会话消息
      messagesModule.dispatch(
        updateMessage({
          conversationId,
          id: paymentNoticeMessage.id,
          properties: paymentNoticeMessage,
        }),
      )
    })

    return
  }

  // 514 - 接收红包消息
  if (
    session.isShowWallet &&
    type === IMServerMessage_ServerMsgType.ReceiveRedPacketMessage &&
    body.oneofKind === "receiveRedPacketMessage"
  ) {
    //  接红包消息暂不处理
    return
  }

  // 515 - 对成员永久禁言
  if (type === IMServerMessage_ServerMsgType.GroupAllForbidMessage && body.oneofKind === "groupAllForbidMessage") {
    window.setTimeout(async () => {
      const { uid, gid } = body.groupAllForbidMessage
      const conversationId = buildConversationId(CONVERSATION_TYPE.GROUP, gid)
      const currentConversationId = getCurrentConversationId()
      await deleteMessageDBByConversationIdAndFromUserId({ conversationId, fromUserId: uid })

      if (currentConversationId === conversationId) {
        groupDeleteFromUsersMessage(uid, conversationId)
        customDispatchEvent(customEvents.MESSAGE_HISTORY)
      }
    }, 200)

    return
  }

  // 上报日志
  delayLogReport("未处理的服务器信息", { serverMessage }, LOG_TYPE.SHORT_CONNECT)

  return console.warn(`未处理的服务器信息 ${type}：${JSON.stringify(body)}`, body)
}
