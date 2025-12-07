import type { EntityId } from "@reduxjs/toolkit"

import { BaseService, Client, ResponseClientTime } from "~/services/java/base"
import { session } from "~/session"

/**
 * 查询群组成员列表的响应
 */
export type QueryListByGroupIdResponse = {
  currentPage: number
  pageSize: number
  pages: number
  totalCount: number
  items: {
    areMyFriend: boolean
    joinTime: string
    nicknameInGroup: string
    role: number
    userAvatar: string
    userName: string
    userNickname: string
    userUid: string
    isDel?: string
    remarks?: string
    roleId?: number
    // 用户所属角色
    roleName?: string
    roleNameEn?: string
    // 增量时间
    latestUpdateTime: number
  }[]
}

/**
 * 根据群组ID和Uid查询群成员信息的响应
 */
export type GetMemberByGidUidResponse = {
  areMyFriend: boolean
  joinTime: string
  nicknameInGroup: string
  role: number
  userAvatar: string
  userName: string
  userNickname: string
  userUid: string
}

export type GetGroupMemberParams = {
  groupId: EntityId
  lastSyncTime?: number
  pageNumber?: number
  pageSize?: number
}

export type SearchGroupMembersResponseItem = {
  groupId: string
  muted: boolean
  role: number
  roleId: number
  title: string
  userAvatar: string
  userUid: string
}

export type SearchGroupMembersResponse = {
  currentPage: number
  items: SearchGroupMembersResponseItem[]
  pageSize: number
  pages: number
  totalCount: number
}

// 查询群组在线成员列表响应
export type GroupOnlineMembersResponseType = string[]

// 群活跃积分查询
export type GroupMemberActivityScoreItem = {
  memberUid: string
  activityScore: number
}

export type GroupMemberActivityScoreResponse = {
  records: GroupMemberActivityScoreItem[]
  total: number
  size: number
  current: number
  orders: []
  hitCount: boolean
  searchCount: boolean
  pages: number
}

/**
 * 群组成员服务
 */
export class GroupMemberService extends BaseService {
  /**
   * 构建群组成员服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "groupMember")
  }

  /**
   * 查询群组成员列表
   * @link http://114.116.9.52:8301/doc.html#/default/群组成员查询类接口/groupListUsingPOST
   *
   * @returns 查询群组成员列表的响应
   * @param params
   */
  async queryListByGroupId(params: GetGroupMemberParams) {
    try {
      return await this._client.postJSON<ResponseClientTime<QueryListByGroupIdResponse> | undefined>(
        `${this._pathPrefix}/queryListByGroupId`,
        {
          groupId: params.groupId,
          pageNumber: params?.pageNumber || 1,
          pageSize: params?.pageSize || 500,
          userUid: session.userId,
          IS_RETURN_CLIENT_TIME: true,
        },
      )
    } catch (e) {
      console.error(e)
    }
  }

  // 获取群成员列表的增量接口
  async syncGroupMembers(groupId: EntityId, lastSyncTime: number) {
    const { data: result, clientTime } = await this._client.postJSON<ResponseClientTime<QueryListByGroupIdResponse>>(
      `${this._pathPrefix}/syncGroupMembers`,
      {
        groupId,
        lastSyncTime,
        userUid: session.userId,
        IS_RETURN_CLIENT_TIME: true,
      },
    )

    if (Array.isArray(result)) {
      return {
        clientTime,
        data: {
          items: result,
          currentPage: 1,
          pages: 1,
          pageSize: result.length,
          totalCount: result.length,
        },
      }
    }

    return {
      clientTime,
      data: {
        items: [],
        currentPage: 1,
        pages: 1,
        pageSize: 0,
        totalCount: 0,
      },
    }
  }

  /**
   * 根据群组 ID 和 Uid 查询群成员信息
   * @link http://114.116.9.52:8301/doc.html#/default/群组成员查询类接口/getMemberByGidUidUsingPOST
   *
   * @param groupId 群组 ID
   * @param userUid 用户 ID
   * @returns 根据群组ID和Uid查询群成员信息的响应
   */
  async getMemberByGidUid(groupId: EntityId, userUid: EntityId): Promise<GetMemberByGidUidResponse> {
    return this._client.postJSON<GetMemberByGidUidResponse>(`${this._pathPrefix}/getMemberByGidUid`, {
      groupId,
      userUid,
    })
  }

  /**
   * 群成员模糊搜索
   */
  searchGroupMembers(groupId: string, keywords: string, pageNumber = 1, pageSize = 50) {
    return this._client.postJSON<SearchGroupMembersResponse>(`${this._pathPrefix}/queryPage`, {
      groupId,
      keywords,
      pageNumber,
      pageSize,
      userUid: session.userId,
    })
  }

  /**
   * 根据群组 ID 查询在线群成员 ID 列表
   * @param groupId 群组 ID
   * @returns 根据群组 ID 在线群成员 ID 列表
   */
  getGroupOnlineMembers(groupId: string) {
    return this._client.get<GroupOnlineMembersResponseType>(`${this._pathPrefix}/queryOnlineMemberIds`, {
      gId: groupId,
      userUid: session.userId,
    })
  }

  // 群成员活跃积分查询
  syncGroupMemberActivityScore({
    groupId,
    lastSyncTime,
    pageNumber = 1,
    pageSize = 500,
  }: {
    groupId: string
    lastSyncTime?: number
    pageNumber?: number
    pageSize?: number
  }) {
    return this._client.postJSON<ResponseClientTime<GroupMemberActivityScoreResponse>>(
      `${this._pathPrefix}/activity/page`,
      {
        groupId,
        lastSyncTime,
        pageNumber,
        pageSize,
        IS_RETURN_CLIENT_TIME: true,
      },
    )
  }
}
