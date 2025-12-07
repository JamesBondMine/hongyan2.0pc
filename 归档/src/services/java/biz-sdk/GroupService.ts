import { GROUP_INVITATION_ENUM, GROUP_PRIVATE_ENUM, GROUP_SWITCH_ENUM } from "~/constant"
import { BaseService, Client, GenericError, ResponseClientTime } from "~/services/java/base"
import { session } from "~/session"
import type { EntityId } from "~/utils"

/**
 * 查询群组列表的响应项目
 */
export type ListResponseItem = {
  groupId: string
  groupName: string
  groupAvatar: string
  msgTop: number
  msgNoPromt: number
  groupStatus: number // (0 封禁，1正常，2已删除)
  leaveGroupStatus: 0 | 1 // 离群状态（0：正常；1：退群）
}

/**
 * 查询群组列表的响应
 */
export type ListResponse = {
  rows: ListResponseItem[]
  total: number
  pages: number
  current: number
}

/**
 * 查询群组详情的响应成员项目
 */
export type GetGroupInfoResponseMemberItem = {
  userUid: string
  userAvatar: string
  userNickname: string
  nicknameInGroup: string
  role: number
}

/**
 * 查询群组详情的响应
 */
export type GetGroupInfoResponse = {
  groupId: string
  groupAvatar: string
  groupName: string
  groupStatus: number
  memberCount: number
  groupMemberList: GetGroupInfoResponseMemberItem[]
  nicknameInGroup: string
  msgNoPromt: number
  msgTop: number
  groupNotice: {
    content?: string
    createTime?: string
    groupId?: string
    noticeCreateNickName?: string
    noticeCreateUserUid?: string
    noticeId?: number
    noticeUpdateUserUid?: string
    status?: number
    topStatus?: number
    translateContent?: string
  }
  userGroupRole: number
  userUid: string
  userInGroup: number
  avatar: string
  isGroupChat: number
  isPrivateChat: boolean
  isNeedVerify?: boolean
  isShowHistory: number
  isMessageInform: number
  groupInformStatus: number
  isNetCall?: number
  isShowQrCode: number
  // 关闭搜索用户
  closeSearchUser: number
  // 清空聊天记录时间
  canMsgTime?: number
  // 是否展示群活跃等级
  isActiveEnabled: GROUP_SWITCH_ENUM
}

/**
 * 查询用户群禁言详情响应
 */
export type GroupForbidResponse = {
  //禁言开始时间（2022-12-07 15:41:15）
  startTime: string
  //禁言到期时间（2022-12-07 15:51:15）
  endTime: string
  //群组是否被禁言 0否 1是
  isGroupChat: number
  //个人是否被禁言 0否 1是
  isGroupForbid: number
}

/**
 * 参数：群成员项目
 */
export type ParamGroupMemberParamsItem = {
  userUid: string
  nickname?: string | undefined
}

/**
 * 创建群组的响应成员项目
 */
export type CreateGroupResponseMemberItem = {
  userUid: string
  userAvatar: string
  userNickname: string
  nicknameInGroup: string
  role: number
}

/**
 * 创建群组的响应
 */
export type CreateGroupResponse = {
  groupId: string
  groupName: string
  groupAvatar: string
  maxMemberCount: number
  groupMemberCount: number
  groupMemberList: CreateGroupResponseMemberItem[]
}

/**
 * 是否开启全员禁言的响应
 */
export type GroupForbidSendMsgResponse = boolean

/**
 * 群组单人禁言状态的响应
 */
export type SaveGroupMemberForbidResponse = boolean

/**
 * 邀请用户加入群聊的响应
 */
export type GroupMemberInviteJoinResponse = boolean

/**
 * 用户移出群聊的响应
 */
export type KickGroupMemberResponse = boolean

/**
 * 删除群公告响应
 */
export type GroupDeleteGroupNoticeResponse = boolean

/**
 * 更新群公告响应
 */
export type GroupUpdateGroupNoticeResponse = boolean

/**
 * 创建群公告响应
 */
export type CreateGroupNoticeResponse = boolean

/**
 * 修改群组昵称的响应
 */
export type GroupNameResponse = boolean

/**
 * 更新群头像的响应
 */
export type UpdateGroupAvatarResponse = boolean

/**
 * 修改用户群昵称的响应
 */
export type GroupNickNameResponse = boolean

/**
 * 退出群组的响应
 */
export type QuitGroupResponse = boolean

/**
 * 设置/取消群管理员的响应
 */
export type GroupAdminMemberResponse = boolean

/**
 * 解散群组的响应
 */
export type DissolutionGroupResponse = boolean

/**
 * 群组中被禁言的用户信息
 */
export type GroupAllForbidState = {
  expireTime: string
  forbidUserIcon: string
  forbidUserNickName: string
  forbidUserUid: EntityId
  updateTime: string
}

/**
 * 群通知列表查询的响应项目
 */
export type GroupNotificationsReqListResponseItem = {
  batchId: string
  beInviteNickname: string
  beInviteTime: string
  beInviteType: number
  beInviteUserId: string
  beStatus: number
  beUserAvatarFileName: string
  groupId: string
  memreqUuid: string
  roleId: number
  userAvatarFileName: string
  userNickName: string
  userUid: string
  beDesc: string
}

/**
 * 群通知列表查询的响应
 */
export type GroupNotificationsReqListResponse = {
  records: GroupNotificationsReqListResponseItem[]
  total: number
  pages: number
  current: number
}

export type GroupActivityActionItem = {
  actionType: string
  score: number
}

export type GroupActivityLevelItem = {
  level: string
  alias: string
  minScore: number
}

// 群活跃等级
export type GroupActivityLevelRulesResponse = {
  actions: GroupActivityActionItem[]
  dailyLimit: number
  levels: GroupActivityLevelItem[]
}

// 查询群公告列表参数
export type GroupNoticeListParams = {
  groupId: EntityId
  pageNumber: number
  pageSize: number
}
export type GroupNoticeListResponseItem = {
  noticeId: number
  groupId: EntityId
  noticeCreateUid: string
  noticeCreateNickname: string
  content: string
  translateContent: string
  createTime: number
  status: number // 状态 0：删除 1：正常
  noticeUpdateUid: string
  noticeUpdateName: string
  modifyTime: string
  noticeUuid: string
  type: number
  topStatus: number // 置顶状态（0：未置顶 1：置顶）
  readStatus: number
}
type GroupNoticeListResponse = {
  rows: GroupNoticeListResponseItem[]
  total: number
  pages: number
  current: number
}

// 查询单个群公告参数
export type GroupNoticeDetailParams = {
  groupId: EntityId
  noticeId: number
}

//群通知置顶/发送消息状态判定
const GroupAnnounceIsTop = (v: string, status: number): number => {
  return {
    isTop: status === 1 || status === 2 ? 1 : 0,
    isSendMsg: status === 0 || status === 2 ? 1 : 0,
  }[v] as number
}

/**
 * 群组服务
 */
export class GroupService extends BaseService {
  /**
   * 构建群组服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "group")
  }

  /**
   * 查询群组列表
   * @link http://114.116.9.52:8301/doc.html#/default/群组查询类接口/groupListUsingPOST_1
   *
   * @returns 查询群组列表的响应
   */
  async list(pageNumber: number, pageSize: number, lastSyncTime?: number): Promise<ResponseClientTime<ListResponse>> {
    return this._client.postJSON<ResponseClientTime<ListResponse>>(`${this._pathPrefix}/list`, {
      userUid: session.userId,
      pageSize,
      pageNumber,
      lastSyncTime,
      IS_RETURN_CLIENT_TIME: true,
    })
  }

  /**
   * 查询群组详情
   * @link http://114.116.9.52:8301/doc.html#/default/群组查询类接口/getGroupInfoUsingPOST
   *
   * @param userUid 用户 ID
   * @param groupId 群组 ID
   * @returns 查询群组详情的响应
   */
  async getGroupInfo(userUid: string, groupId: string) {
    return this._client.postJSON<ResponseClientTime<GetGroupInfoResponse>>(`${this._pathPrefix}/getGroupInfo`, {
      userUid,
      groupId,
      IS_RETURN_CLIENT_TIME: true,
    })
  }

  /**
   * 查询用户群禁言详情
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/groupForbidUsingPOST
   *
   * @param groupId 群组 ID
   * @param userUid 用户 ID
   * @returns 查询用户群禁言详情响应
   */
  async groupForbid(groupId: string, userUid: string): Promise<GroupForbidResponse> {
    return this._client.postJSON<GroupForbidResponse>(`${this._pathPrefix}/groupForbid`, { groupId, userUid })
  }

  /**
   * 获取群内所有禁言成员列表
   * @param groupId 群组 ID
   * @param userUid 用户 ID
   * @returns 获取群内所有禁言成员列表
   */
  async findAllForbid(groupId: string): Promise<GroupAllForbidState[]> {
    try {
      return await this._client.postJSON(`${this._pathPrefix}/findAllForbid`, { groupId, userUid: session.userId })
    } catch (e: any) {
      if (e?.code === 41009) {
        return Promise.resolve([])
      }

      throw new GenericError(e)
    }
  }

  /**
   * 创建群组
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/createGroupUsingPOST
   *
   * @param groupMemberParams 群成员列表
   * @param ownerUid 群主用户 ID
   * @param userUid 用户 ID
   * @returns 创建群组的响应
   */
  async createGroup(
    groupMemberParams: ParamGroupMemberParamsItem[],
    ownerUid: string,
    userUid: string,
  ): Promise<CreateGroupResponse> {
    return this._client.postJSON<CreateGroupResponse>(`${this._pathPrefix}/createGroup`, {
      groupMemberParams,
      ownerUid,
      userUid,
    })
  }

  /**
   * 群组单人禁言状态
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/saveGroupMemberForbidUsingPOST
   *
   * @param expireTime 禁言时长，单位分钟（永久禁言为 -1）
   * @param forbidUidList 禁言用户 ID 列表
   * @param groupId 群组 ID
   * @param operationType 是否开启禁言（1：开启，0：关闭）
   * @param userUid 用户 ID
   * @returns 群组单人禁言状态的响应
   */
  async saveGroupMemberForbid(
    expireTime: number,
    forbidUidList: string[],
    groupId: string,
    operationType: number,
    userUid: string,
  ): Promise<SaveGroupMemberForbidResponse> {
    return this._client.postJSON<SaveGroupMemberForbidResponse>(`${this._pathPrefix}/saveGroupMemberForbidV2`, {
      expireTime,
      forbidUidList,
      groupId,
      operationType,
      userUid,
    })
  }
  /*
   *  删除 群成员 所有发送的消息
   *  删除指定用户在群中的所有历史消息，包括收藏、会话缓存和聊天记录
   *
   * @param groupId 群组ID
   * @param userUid 操作者用户ID
   * @param targetUidList 要删除历史消息的用户ID列表
   * @param reason 删除原因（可选）
   * */
  async deleteGroupMemberAllMsg(groupId: string, userUid: string, targetUidList: string[], reason?: string) {
    return this._client.postJSON<ResponseClientTime<SaveGroupMemberForbidResponse>>(
      `${this._pathPrefix}/deleteGroupMemberHistory`,
      {
        groupId,
        userUid,
        targetUidList,
        reason,
        IS_RETURN_CLIENT_TIME: true,
      },
    )
  }

  /**
   * 邀请用户加入群聊
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/groupMemberInviteJoinUsingPOST
   *
   * @param groupId 群组 ID
   * @param groupMemberParams 群成员列表
   * @param userUid 用户 ID
   * @returns 邀请用户加入群聊的响应
   */
  async groupMemberInviteJoin(
    groupId: string,
    groupMemberParams: ParamGroupMemberParamsItem[],
    userUid: string,
    inviteDesc?: string,
  ): Promise<GroupMemberInviteJoinResponse> {
    return this._client.postJSON<GroupMemberInviteJoinResponse>(`${this._pathPrefix}/groupMemberInviteJoin`, {
      groupId,
      groupMemberParams,
      userUid,
      inviteDesc,
    })
  }

  /**
   * 用户移除群聊
   * @link http://114.116.9.52:8301/doc.html#/default/%E7%BE%A4%E7%BB%84%E6%93%8D%E4%BD%9C%E6%8E%A5%E5%8F%A3/kickGroupMemberUsingPOST
   *
   * @param groupId 群组 ID
   * @param groupMemberUidList 移除群成员列表
   * @param userUid 用户 ID
   * @returns 邀请用户加入群聊的响应
   */
  async kickGroupMember(groupId: string, groupMemberUidList: EntityId[], userUid: string, delMemberMsg: boolean) {
    return this._client.postJSON<ResponseClientTime<KickGroupMemberResponse>>(`${this._pathPrefix}/kickGroupMember`, {
      groupId,
      groupMemberUidList,
      userUid,
      delMemberMsg,
      IS_RETURN_CLIENT_TIME: true,
    })
  }

  /**
   * 创建群公告
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/createGroupNoticeUsingPOST
   *
   * @param groupId 群组 ID
   * @param noticeContent 群公告内容
   * @param translateContent 群公告译文内容
   * @param status 是否置顶 （1：置顶，0：取消置顶）
   * @returns 创建群公告的响应
   */
  async createGroupNotice(
    groupId: string,
    noticeContent: string,
    translateContent: string,
    status: number,
  ): Promise<CreateGroupNoticeResponse> {
    return this._client.postJSON<CreateGroupNoticeResponse>(`${this._pathPrefix}/createGroupNotice`, {
      groupId,
      noticeContent,
      translateContent,
      isTop: GroupAnnounceIsTop("isTop", status),
      isSendMsg: GroupAnnounceIsTop("isSendMsg", status),
      userUid: session.userId,
    })
  }

  // 查询群公告列表
  async queryGroupNoticeList(params: GroupNoticeListParams): Promise<GroupNoticeListResponse> {
    return this._client.postJSON(`${this._pathPrefix}/groupNotice`, {
      ...params,
      userUid: session.userId,
    })
  }

  // 查询单个群公告
  async queryGroupNotice(params: GroupNoticeDetailParams): Promise<GroupNoticeListResponseItem> {
    return this._client.postJSON(`${this._pathPrefix}/groupNoticeOne`, {
      ...params,
      userUid: session.userId,
    })
  }

  /**
   * 删除群公告
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/delGroupNoticeUsingPOST
   *
   * @param noticeId 群公告 ID
   * @param groupId 群组 ID
   * @param userUid 用户 ID
   * @returns 删除群公告的响应
   */
  async delGroupNotice(groupId: string, noticeId: string, userUid: string): Promise<GroupDeleteGroupNoticeResponse> {
    return this._client.postJSON<GroupDeleteGroupNoticeResponse>(`${this._pathPrefix}/delGroupNotice`, {
      groupId,
      noticeId,
      userUid,
    })
  }

  /**
   * 更新群公告
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/updateGroupNoticeUsingPOST
   *
   * @param noticeId 群公告Id
   * @param groupId 群组ID
   * @param userUid 用户 ID
   * @param noticeContent 群公告内容
   * @param translateContent 群公告译文内容
   * @param status 是否置顶 （1：置顶，0：取消置顶）
   * @returns 更新群公告的响应
   */
  async updateGroupNotice(
    noticeId: string,
    groupId: string,
    userUid: string,
    noticeContent: string,
    translateContent: string,
    status: number,
  ): Promise<GroupUpdateGroupNoticeResponse> {
    return this._client.postJSON<GroupUpdateGroupNoticeResponse>(`${this._pathPrefix}/updateGroupNotice`, {
      noticeId,
      groupId,
      userUid,
      noticeContent,
      translateContent,
      //是否置顶
      isTop: GroupAnnounceIsTop("isTop", status),
      isSendMsg: GroupAnnounceIsTop("isSendMsg", status),
      status: 6,
    })
  }

  /**
   * 修改群组昵称
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/groupNameUsingPOST
   *
   * @param groupId 群组 ID
   * @param groupName 群组名称
   * @returns 修改群组名称的响应
   */
  async groupName(groupId: string, groupName: string): Promise<GroupNameResponse> {
    return this._client.postJSON<GroupNameResponse>(`${this._pathPrefix}/groupName`, {
      groupId,
      groupName,
      userUid: session.userId,
    })
  }

  /**
   * 更新群头像
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/updateGroupAvatarUsingPOST
   *
   * @param groupId 群组 ID
   * @param avatar 群头像地址
   * @returns 更新群头像的响应
   */
  async updateGroupAvatar(groupId: string, avatar: string): Promise<UpdateGroupAvatarResponse> {
    return this._client.postJSON<UpdateGroupAvatarResponse>(`${this._pathPrefix}/updateGroupAvatar`, {
      groupId,
      avatar,
      userUid: session.userId,
    })
  }

  /**
   * 修改用户群昵称
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/groupNickNameUsingPOST
   *
   * @param groupId 群组 ID
   * @param groupNickname 群昵称
   * @returns 修改用户群昵称的响应
   */
  async groupNickName(groupId: string, groupNickname: string): Promise<GroupNickNameResponse> {
    return this._client.postJSON<GroupNickNameResponse>(`${this._pathPrefix}/groupNickName`, {
      groupId,
      groupNickname,
      userUid: session.userId,
    })
  }

  /**
   * 退出群组
   *
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/quitGroup
   * @param groupId 群组 ID
   * @returns 退出群组的响应
   */
  async quitGroup(groupId: string) {
    return this._client.postJSON<ResponseClientTime<QuitGroupResponse>>(`${this._pathPrefix}/quitGroup`, {
      groupId,
      userUid: session.userId,
      IS_RETURN_CLIENT_TIME: true,
    })
  }

  /**
   * 设置/取消群管理员
   *
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/updateGroupManagerUsingPOST
   * @param groupId 群组ID
   * @param groupMemberUidList 群成员用户 ID
   * @param operationType 设置/取消（1：设置，2：取消）
   * @returns 设置/取消群管理员的响应
   */
  async groupAdminMember(
    groupId: EntityId,
    groupMemberUidList: EntityId[],
    operationType: number,
  ): Promise<GroupAdminMemberResponse> {
    return this._client.postJSON<GroupAdminMemberResponse>(`${this._pathPrefix}/groupAdminMember`, {
      groupId,
      groupMemberUidList,
      operationType,
      userUid: session.userId,
    })
  }

  /**
   * 解散群组
   *
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/dissolutionGroupUsingPOST
   * @param groupId 群组 ID
   * @returns 退出群组的响应
   */
  async dissolutionGroup(groupId: EntityId) {
    return this._client.postJSON<ResponseClientTime<DissolutionGroupResponse>>(`${this._pathPrefix}/dissolutionGroup`, {
      groupId,
      userUid: session.userId,
      IS_RETURN_CLIENT_TIME: true,
    })
  }

  /**
   * 转让群主
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/groupTransferOwner
   * @param groupId 群组 ID
   * @param ownerUid 新群主用户 Uid
   * @returns 转让群主的响应
   */
  async groupTransferOwner(groupId: string, ownerUid: string): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/groupTransferOwner`, {
      groupId,
      ownerUid,
      userUid: session.userId,
    })
  }

  /**
   * 是否开启全员禁言
   * @link http://114.116.9.52:8301/doc.html#/default/群组操作接口/groupForbidSendMsgUsingPOST
   * @param groupId 群组 ID
   * @param operationType 是否开启禁言[1:开启,0:关闭]
   * @returns 转让群主的响应
   */
  async groupForbidSendMsg(groupId: EntityId, operationType: number): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/groupForbidSendMsg`, {
      groupId,
      operationType,
      userUid: session.userId,
    })
  }

  /**
   * 切换群私密
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/%E7%BE%A4%E7%BB%84%E6%93%8D%E4%BD%9C%E6%8E%A5%E5%8F%A3/groupPrivateChatStatusUsingPOST
   * @param groupId 群组 ID
   * @param status 是否开启群私密
   */
  async toggleGroupPrivate(groupId: EntityId, status: GROUP_PRIVATE_ENUM): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/groupPrivateChatStatus`, {
      groupId,
      status,
      userUid: session.userId,
    })
  }

  /**
   * 切换群邀请
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/群组操作接口/joinGroupStatusUsingPOST
   * @param groupId 群组 ID
   * @param status 是否开启群邀请
   */
  async toggleGroupInvitation(groupId: EntityId, status: GROUP_INVITATION_ENUM): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/joinGroupStatus`, {
      groupId,
      status,
      userUid: session.userId,
    })
  }

  /**
   * 修改群新成员是否展示历史记录
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/群组操作接口/joinGroupStatusUsingPOST
   * @param groupId 群组 ID
   * @param status 是否开启群邀请
   */
  async toggleGroupIsShowHistory(groupId: EntityId, status: GROUP_INVITATION_ENUM): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/isShowHistory`, {
      groupId,
      status,
      userUid: session.userId,
    })
  }

  /**
   * 关闭群提示
   * @link http://120.46.129.18:8201/doc.html#/default/%E7%BE%A4%E7%BB%84%E6%93%8D%E4%BD%9C%E6%8E%A5%E5%8F%A3/updateGroupMessageInformStatusUsingPOST
   * @param groupId 群组 ID
   * @param status 是否开启群提示
   */
  async toggleGroupPrompt(groupId: EntityId, status: GROUP_INVITATION_ENUM): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/updateGroupMessageInformStatus`, {
      groupId,
      status,
      userUid: session.userId,
    })
  }

  // 关闭群二维码
  async toggleGroupCode(groupId: EntityId, isShowQrCode: GROUP_INVITATION_ENUM): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/groupQrcodeShow`, {
      groupId,
      isShowQrCode,
      userUid: session.userId,
    })
  }

  /**
   * 切换群关闭音视频
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/群组操作接口/updateGroupNetCallStatusPOST
   * @param groupId 群组 ID
   * @param status 是否群关闭音视频
   */
  async toggleGroupTurnOffAudioAndVideo(groupId: EntityId, status: GROUP_INVITATION_ENUM): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/updateGroupNetCallStatus`, {
      groupId,
      status,
      userUid: session.userId,
    })
  }

  /**
   *    群通知列表查询
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/群组操作接口/groupMemberReqUserIdUsingPOST
   *
   *
   * @returns 群通知列表查询的响应
   */
  async groupNotificationsReqList(): Promise<GroupNotificationsReqListResponse> {
    return this._client.postJSON<GroupNotificationsReqListResponse>(`${this._pathPrefix}/groupMemberReqUserId`, {
      userUid: session.userId,
      pageSize: 1000,
    })
  }

  /**
   * 同意/拒绝入群
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/群组操作接口/groupMemberReqVerifyUsingPOST
   *
   * @param groupId 群组 ID 参数
   * @param status 审核状态 参数
   * @param memreqUuid 唯一  ID 参数
   *
   * @returns 同意/拒绝入群的响应
   */
  async groupMemberReqVerify(groupId: string, status: number, memreqUuid: string): Promise<void> {
    return this._client.postJSON<void>(`${this._pathPrefix}/groupMemberReqVerifyBatch`, {
      verfiyStatus: status,
      verfiyUserId: session.userId,
      memreqParams: [
        {
          groupId,
          memreqUuid,
        },
      ],
    })
  }

  // 群成员活跃度等级规则查询
  groupActivityLevelRules(groupId?: string) {
    return this._client.get<GroupActivityLevelRulesResponse>(`${this._pathPrefix}/activity/config/get`, {
      gId: groupId,
    })
  }

  // 群成员活跃度等级开关
  toggleGroupActivityLevelShow({
    groupId,
    isActiveEnabled,
  }: {
    groupId?: string
    isActiveEnabled?: GROUP_SWITCH_ENUM
  }) {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/groupActivityShow`, {
      groupId,
      isActiveEnabled,
      userUid: session.userId,
    })
  }
}
