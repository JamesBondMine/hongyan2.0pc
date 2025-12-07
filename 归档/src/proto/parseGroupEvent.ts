import { EntityId } from "@reduxjs/toolkit"

import { fetchSensitiveList } from "~/utils/sensitive"

import { CONVERSATION_TYPE_LOOKUP } from "./consts"
import { IMServerMessage, IMServerMessage_ServerMsgType } from "./im_message"
import type { GroupEvent } from "./types"

/**
 * 反序列化群组事件
 *
 * @param serverMessage 反序列化后的服务器消息
 */
export const parseGroupEvent = (serverMessage: IMServerMessage): GroupEvent | undefined => {
  const { sMsgType: type, messageBody: body, to: toId, sMsgId, sendTime } = serverMessage

  // 2 - 同步群聊
  if (type === IMServerMessage_ServerMsgType.SynchroMessage && body.oneofKind === "synchroMessage") {
    const { cType: cType, sessionId: groupId } = body.synchroMessage
    const conversationType = CONVERSATION_TYPE_LOOKUP[cType]

    // 仅处理群组相关同步事件，跳过其他事件
    if (conversationType === "GROUP") {
      return { type: "GROUP_SYNC", event: { groupId }, sendTime }
    }
  }

  // 4 - 清空聊天记录
  if (type === IMServerMessage_ServerMsgType.DelMsgMessage && body.oneofKind === "delMsgMessage") {
    const { cType: cType, toUid } = body.delMsgMessage
    const conversationType = CONVERSATION_TYPE_LOOKUP[cType]

    // 仅处理群组相关同步事件，跳过其他事件
    if (conversationType === "GROUP") {
      return { type: "GROUP_DEL_MSG", event: { groupId: `GROUP-${toUid}` }, sendTime }
    }
  }

  // 6 - 更新敏感词列表
  if (type === IMServerMessage_ServerMsgType.UpdateSensitiveWordMessage) {
    fetchSensitiveList()

    return
  }

  // 200 - 用户创建群聊
  if (type === IMServerMessage_ServerMsgType.CreateGroupMessage && body.oneofKind === "createGroupMessage") {
    const {
      gid: groupId,
      uid: operatorId,
      inviteUid,
      gName,
      gid,
      gHeader,
      groupInfo,
      nick,
      isSilence,
    } = body.createGroupMessage
    const memberIds = inviteUid.map(({ uId }) => uId)

    return {
      type: "GROUP_INVITE",
      event: {
        groupId,
        operatorId,
        memberIds,
        gName,
        gid,
        gHeader,
        groupInfo,
        nick,
        type: "create",
        toId,
        informUid: [operatorId],
        informSwitch: 1,
        isSilence,
      },
      sendTime,
    }
  }

  // 202 - 用户加入群聊
  if (type === IMServerMessage_ServerMsgType.JoinConfirmGroupMessage && body.oneofKind === "joinConfirmGroupMessage") {
    const { gid: groupId, uid: memberId } = body.joinConfirmGroupMessage

    return {
      type: "GROUP_JOIN",
      event: { groupId, memberId },
      sendTime,
    }
  }

  // 203 - 用户退出群聊
  if (type === IMServerMessage_ServerMsgType.OutGroupMessage && body.oneofKind === "outGroupMessage") {
    const { gid: groupId, uid: memberId, informSwitch, informUid } = body.outGroupMessage

    return {
      type: "GROUP_LEAVE",
      event: { groupId, memberId, informSwitch, informUid },
      sendTime,
    }
  }

  // 204 - 管理员移除群成员
  if (type === IMServerMessage_ServerMsgType.KickGroupMessage && body.oneofKind === "kickGroupMessage") {
    const {
      gid: groupId,
      uid: memberId,
      operateUid: operatorId,
      msgDel,
      informSwitch,
      informUid,
    } = body.kickGroupMessage

    return {
      type: "GROUP_REMOVE_MEMBER",
      event: { groupId, memberId, operatorId, msgDel, informSwitch, informUid },
      sendTime,
    }
  }

  // 205 - 群主解散群组
  if (type === IMServerMessage_ServerMsgType.DelGroupMessage && body.oneofKind === "delGroupMessage") {
    const { gid: groupId, uid: operatorId } = body.delGroupMessage

    return {
      type: "GROUP_DISSOLVE",
      event: { groupId, operatorId },
      sendTime,
    }
  }

  // 206 - 群主转移群主
  if (type === IMServerMessage_ServerMsgType.TransferOwnerMessage && body.oneofKind === "transferOwnerMessage") {
    const { gid: groupId, uid: memberId, oldUid: operatorId, informSwitch, informUid } = body.transferOwnerMessage

    return {
      type: "GROUP_TRANSFER_OWNER",
      event: { groupId, memberId, operatorId, informSwitch, informUid },
      sendTime,
    }
  }

  // 207A - 管理员开启或关闭群禁言
  if (type === IMServerMessage_ServerMsgType.EstoppelGroupMessage && body.oneofKind === "groupStatusMessage") {
    const { gid: groupId, uid: operatorId, status: mutedValue, nick } = body.groupStatusMessage
    const muted = mutedValue === 1

    return {
      type: "GROUP_MUTE",
      event: {
        groupId,
        operatorId,
        muted,
        isAdmin: true,
        nickname: nick,
      },
      sendTime,
    }
  }

  // 207B - 管理员开启或关闭群成员禁言
  if (
    type === IMServerMessage_ServerMsgType.GroupSingleForbidMessage &&
    body.oneofKind === "groupSingleForbidMessage"
  ) {
    const {
      gid: groupId,
      fromUid: operatorId,
      toUid: memberId,
      status: mutedValue,
      expireTime: duration,
    } = body.groupSingleForbidMessage
    const muted = mutedValue === 1

    return {
      type: "GROUP_MUTE_MEMBER",
      event: {
        groupId,
        memberId,
        operatorId,
        muted,
        duration,
      },
      sendTime,
    }
  }

  // 208 - 管理员编辑群公告
  if (type === IMServerMessage_ServerMsgType.NoticeGroupMessage && body.oneofKind === "noticeGroupMessage") {
    const {
      noticeId,
      gid: groupId,
      uid: operatorId,
      notice: announcement,
      transNotice: announcementTranslate,
      isSendMsg,
      isTop,
    } = body.noticeGroupMessage

    return {
      type: "GROUP_EDIT_ANNOUNCEMENT",
      event: {
        id: Number(noticeId),
        groupId,
        operatorId,
        announcement,
        announcementTranslate,
        isSendMsg,
        isTop,
      },
      sendTime,
    }
  }

  // 209 - 群封禁 / 群解封
  if (type === IMServerMessage_ServerMsgType.LockAndNoGroupMessage && body.oneofKind === "groupStatusMessage") {
    const { gid: groupId, uid: operatorId, status } = body.groupStatusMessage

    return {
      type: "GROUP_BANNED",
      event: {
        groupId,
        operatorId,
        status: status === 1 ? "BANNED" : "NORMAL",
      },
      sendTime,
    }
  }

  // 210 - 管理员修改群名称
  if (type === IMServerMessage_ServerMsgType.NameGroupMessage && body.oneofKind === "nameGroupMessage") {
    const { gid: groupId, uid: operatorId, gName: name } = body.nameGroupMessage

    return {
      type: "GROUP_EDIT_NAME",
      event: {
        groupId,
        operatorId,
        name,
      },
      sendTime,
    }
  }

  // 211 - 群主设置或移除管理员
  if (type === IMServerMessage_ServerMsgType.AdminGroupMessage && body.oneofKind === "adminGroupMessage") {
    const {
      gid: groupId,
      operateUid: operatorId,
      adminInfo,
      type: addedValue,
      informUid,
      informSwitch,
    } = body.adminGroupMessage
    const memberIds = adminInfo.map(({ uId }) => uId)
    const added = addedValue === 1

    return {
      type: "GROUP_EDIT_OPERATORS",
      event: {
        groupId,
        memberIds,
        operatorId,
        added,
        informUid,
        informSwitch,
      },
      sendTime,
    }
  }

  // 212 - 是否开启群私密
  if (type === IMServerMessage_ServerMsgType.NoChatGroupMessage && body.oneofKind === "groupStatusMessage") {
    const { reason, status, gid: groupId, uid: operatorId } = body.groupStatusMessage

    return {
      type: "GROUP_PRIVATE",
      event: {
        groupId,
        status,
        reason,
        operatorId,
      },
      sendTime,
    }
  }

  // 213 - 管理员开启或关闭进群验证
  if (type === IMServerMessage_ServerMsgType.JoinVerifyGroupMessage && body.oneofKind === "groupStatusMessage") {
    const { gid: groupId, uid: operatorId, status: mutedValue } = body.groupStatusMessage

    return {
      type: "GROUP_INVITATION",
      event: {
        groupId,
        operatorId,
        muted: mutedValue === 1,
      },
      sendTime,
    }
  }

  // 214 - 发起群邀请事件
  if (
    type === IMServerMessage_ServerMsgType.InviteJoinRepGroupMessage &&
    body.oneofKind === "inviteJoinRepGroupMessage"
  ) {
    const { inviteUid, gid: groupId } = body.inviteJoinRepGroupMessage

    return {
      type: "GROUP_NOTIFICATIONS_UNREAD_MESSAGE",
      event: {
        groupId,
        unReadCount: Number(inviteUid.length && 1),
        messageId: sMsgId,
      },
      sendTime,
    }
  }

  // 215 - 用户接受邀请加入群聊
  if (
    type === IMServerMessage_ServerMsgType.InviteConfirmGroupMessage &&
    body.oneofKind === "inviteConfirmGroupMessage"
  ) {
    // 按产品要求发送创建群的事件
    // const { gid: groupId, uid: operatorId, inviteUid } = body.inviteConfirmGroupMessage
    const {
      gid: groupId,
      uid: operatorId,
      inviteUid,
      gName,
      gid,
      gHeader,
      // groupInfo,
      nick,
      informUid,
      informSwitch,
      type,
      isSilence,
    } = body.inviteConfirmGroupMessage

    const memberIds = inviteUid.map(({ uId }) => uId)

    return {
      type: "GROUP_INVITE",
      // event: { groupId, operatorId, memberIds },
      event: {
        groupId,
        operatorId,
        memberIds,
        gName,
        gid,
        gHeader,
        nick,
        type: "create",
        toId,
        informSwitch,
        informUid,
        isGroupQrCode: type === 4,
        isSilence,
      },
      sendTime,
    }
  }

  // 216 - 用户被移除后在群内发送消息
  if (type === IMServerMessage_ServerMsgType.MemberNoGroupMessage && body.oneofKind === "groupTipChatMessage") {
    const { gid: groupId } = body.groupTipChatMessage

    return {
      type: "GROUP_CHAT_ERROR",
      event: { groupId, type: "REMOVED" },
      sendTime,
    }
  }

  // 217 - 用户在已解散的群内发送消息
  if (type === IMServerMessage_ServerMsgType.NullGroupMessage && body.oneofKind === "groupTipChatMessage") {
    const { gid: groupId } = body.groupTipChatMessage

    return {
      type: "GROUP_CHAT_ERROR",
      event: { groupId, type: "DISSOLVED" },
      sendTime,
    }
  }

  // 218 - 用户在开启群禁言的群内发送消息
  if (type === IMServerMessage_ServerMsgType.GroupNoChatMessage && body.oneofKind === "groupTipChatMessage") {
    const { gid: groupId } = body.groupTipChatMessage

    return {
      type: "GROUP_CHAT_ERROR",
      event: { groupId, type: "GROUP_MUTED" },
      sendTime,
    }
  }

  // 219 - 管理员删除群公告
  if (type === IMServerMessage_ServerMsgType.DelGroupNotice && body.oneofKind === "delGroupNotice") {
    const { gid: groupId, uid: operatorId } = body.delGroupNotice

    return {
      type: "GROUP_DELETE_ANNOUNCEMENT",
      event: { groupId, operatorId },
      sendTime,
    }
  }

  // 230 - 邀请好友进群，但是好友不存在，该消息只转发给邀请加入的用户
  if (
    type === IMServerMessage_ServerMsgType.InviteJoinGroupNoFriendMessage &&
    body.oneofKind === "inviteJoinGroupNoFriendMessage"
  ) {
    const {
      gid: groupId,
      uid: userId,
      operateUid: targetUserId,
      operateNick: targetUserNickName,
    } = body.inviteJoinGroupNoFriendMessage

    return {
      type: "GROUP_INVITE_ERROR",
      event: { groupId, userId, targetUserId, targetUserNickName },
      sendTime,
    }
  }

  // 231 - 管理员修改群头像
  if (type === IMServerMessage_ServerMsgType.AvatarGroupMessage && body.oneofKind === "avatarGroupMessage") {
    const { gid: groupId, uid: operatorId, gAvatar } = body.avatarGroupMessage

    return {
      type: "GROUP_EDIT_AVATAR",
      event: { groupId, operatorId, avatar: gAvatar },
      sendTime,
    }
  }

  // 232 - 定时删除消息推送
  if (type === IMServerMessage_ServerMsgType.ScheduleDeleteMessage && body.oneofKind === "scheduleDeleteMessage") {
    const { peerUid } = body.scheduleDeleteMessage
    const groupId: EntityId = peerUid

    return {
      type: "GROUP_MESSAGE_CLEAR_TIME",
      event: { groupId, ...body.scheduleDeleteMessage },
      sendTime,
    }
  }

  // 234 - 管理员发起群关闭音视频事件
  if (type === IMServerMessage_ServerMsgType.GroupIsAllowNetCallMessage && body.oneofKind === "groupStatusMessage") {
    const { gid: groupId, uid: operatorId, status: mutedValue } = body.groupStatusMessage

    return {
      type: "GROUP_SYNC",
      event: {
        groupId,
        operatorId,
        muted: mutedValue === 1,
      },
      sendTime,
    }
  }

  // 237 邀请好友进群，邀请人被被邀请人拉黑
  if (
    type === IMServerMessage_ServerMsgType.InviteJoinGroupBlackFriendMessage &&
    body.oneofKind === "inviteJoinGroupBlackFriendMessage"
  ) {
    const {
      gid: groupId,
      uid: userId,
      operateUid: targetUserId,
      operateNick: targetUserNickName,
    } = body.inviteJoinGroupBlackFriendMessage

    return {
      type: "GROUP_INVITE_BLACK_ERROR",
      event: { groupId, userId, targetUserId, targetUserNickName },
      sendTime,
    }
  }

  // 238 - 是否可查看历史消息
  if (type === IMServerMessage_ServerMsgType.IsShowHistoryMessage && body.oneofKind === "groupStatusMessage") {
    const { gid: groupId, uid: userId, nick: targetUserNickName, status } = body.groupStatusMessage

    return {
      type: "GROUP_IS_SHOW_HISTORY_MESSAGE",
      event: { groupId, userId, targetUserNickName, status },
      sendTime,
    }
  }

  return
}
