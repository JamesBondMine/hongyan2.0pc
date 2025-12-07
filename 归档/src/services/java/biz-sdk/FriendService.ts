import { BaseService, Client, ResponseClientTime } from "~/services/java/base"
import { session } from "~/session"
import type { EntityId } from "~/utils"

/**
 * 获取好友详情的响应
 */
export type DetailByUserUidAndFriendUserUidResponse = {
  avatar: string
  // 是否清空好友聊天记录
  canMsgTime?: number
  descRemark: string
  friendUserUID: string
  msgNoPromt: number
  msgTop: number
  nickname: string
  nicknamePinyin?: string
  remarks: string
  remarksPinyin?: string
  userName: string
  // 好友状态
  status: number
}

/**
 * 发送好友邀请的响应
 */
export type AddFriendResponse = boolean

/**
 * 好友邀请信息列表查询的响应项目
 */
export type FriendReqListResponseItem = {
  beDisableStatus: number
  beRoleId: number
  beStatus: number
  beUserAvatar: string
  beUserNickname: string
  beUserUid: string
  expireTime: string
  fromRoleId: number
  fromUserAvatar: string
  fromUserUid: string
  fromDisableStatus: number
  hashKey: string
  nickname: string
  roleName: string
  roleNameEn: string
  friendAddType: number
  sendIp: string
  sendTime: string
  userUid: string
  id: string
  // 本地字段
  isRead?: number
  isDel?: number
}

/**
 * 好友邀请信息列表查询的响应
 */
export type FriendReqListResponse = {
  rows: FriendReqListResponseItem[]
  total: number
  pages: number
  current: number
}

/**
 * 好友邀请信息增量数据
 */
export type SyncFriendReqListResponseItem = {
  hashKey: string
  beStatus: number
  latestUpdateTime: string
}

/**
 * 好友邀请信息增量数据响应
 */
export type SyncFriendReqListResponse = {
  records: SyncFriendReqListResponseItem[]
  total: number
  size: number
  current: number
  orders: []
  hitCount: boolean
  searchCount: boolean
  pages: number
}

/**
 * 获取好友列表的响应项目
 */
export type ListResponseItem = {
  friendUserUID: string
  nickname: string
  nicknamePinyin: string
  avatar: string
  userAvatarFileName: string
  userName: string
  remarks: string
  remarksPinyin: string
  msgTop: number
  msgNoPromt: number
  descRemark: string
  onlineStatus: number
  disableStatus: number
  ugUuid?: string | undefined
  // 用户所属角色
  roleId?: number
  roleName?: string
  roleNameEn?: string
  status: 0 | 1 // 好友状态 --> 1：是好友 0：不是好友（已删除好友）
}

/**
 * 获取好友列表的响应
 */
export type ListResponse = {
  rows: ListResponseItem[]
  total: number
  size: number
  current: number
  orders: []
  hitCount: boolean
  searchCount: boolean
  pages: number
}

/**
 * 同意添加好友的响应
 */
export type FriendReqVerifyResponse = void

/**
 * 删除好友的响应
 */
export type DeleteFriendResponse = boolean

/**
 * 根据用户ID获取黑名单列表的响应
 */
export type FriendBlockListResponse = {
  avatar: string
  descRemark: string
  friendUserUID: string
  msgNoPromt: number
  msgTop: number
  nickname: string
  nicknamePinyin: string
  remarks: string
  remarksPinyin: string
  status: number
  userAvatarFileName: string
  userMail: string
  userSex: number
  walletAddress: string
  whatsUp: string
}[]

/**
 * 加入/移除黑名单的响应
 */
export type FriendBlockResponse = boolean

/**
 * 好友添加类型
 */
export enum FriendAddType {
  //  ID 搜索
  ID_SEARCH = 1,
}

// 好友在线状态响应数据
export type AllOnlineFriendIdsResponseType = {
  rows: string[]
  total: number
  pages: number
  current: number
}

// 发现item
export type DiscoverPageItem = {
  discoverIcon: string
  discoverName: string
  discoverUrl: string
  discoverUuid: string
}

/**
 * 好友服务
 */
export class FriendService extends BaseService {
  /**
   * 构建好友服务
   *
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "friend")
  }

  /**
   * 获取好友详情
   * @link http://114.116.9.52:8301/doc.html#/default/好友操作类接口/friendDetailUsingPOST
   *
   * @param friendUserUid 好友用户 ID
   * @returns 获取好友详情的响应
   */
  async detailByUserUidAndFriendUserUid(friendUserUid: string): Promise<DetailByUserUidAndFriendUserUidResponse> {
    return this._client.postJSON<DetailByUserUidAndFriendUserUidResponse>(
      `${this._pathPrefix}/detailByUserUidAndFriendUserUid`,
      {
        friendUserUid,
        userUid: session.userId,
      },
    )
  }

  /**
   * 发送好友邀请
   * @link http://114.116.9.52:8301/doc.html#/default/好友操作类接口/addFriendUsingPOST
   *
   * @param friendUserUid 好友用户 ID
   * @param friendAddType 好友添加类型
   * @returns 发送好友邀请的响应
   */
  async addFriend(
    friendUserUid: string,
    friendAddType: FriendAddType = FriendAddType.ID_SEARCH,
  ): Promise<AddFriendResponse> {
    return this._client.postJSON<AddFriendResponse>(`${this._pathPrefix}/addFriend`, {
      friendUserUid,
      friendAddType,
      userUid: session.userId,
    })
  }

  /**
   * 好友邀请信息列表查询
   * @link http://114.116.9.52:8301/doc.html#/default/好友操作类接口/friendReqListUsingPOST
   * @param pageNumber  起始页(从1开始)
   * @param pageSize    每页数据大小
   * @param pageStart   起始索引(从0开始)
   * @param lastSyncTime 增量更新
   * @returns 好友邀请信息列表查询的响应
   */
  async friendReqList(pageNumber: number, pageSize: number): Promise<FriendReqListResponse> {
    return this._client.postJSON<FriendReqListResponse>(`${this._pathPrefix}/friendReqList`, {
      pageNumber,
      pageSize,
      userUid: session.userId,
    })
  }

  async friendReqListV2({ pageNumber, pageSize }: { pageNumber: number; pageSize: number }) {
    return this._client.postJSON<FriendReqListResponse>(`${this._pathPrefix}/v2/friendReqList`, {
      pageNumber,
      pageSize,
      userUid: session.userId,
    })
  }

  async syncReqList({
    lastSyncTime,
    pageNumber,
    pageSize,
  }: {
    lastSyncTime?: number
    pageNumber: number
    pageSize: number
  }) {
    return this._client.postJSON<ResponseClientTime<SyncFriendReqListResponse>>(`${this._pathPrefix}/syncReqList`, {
      pageNumber,
      pageSize,
      lastSyncTime,
      userUid: session.userId,
      IS_RETURN_CLIENT_TIME: true,
    })
  }

  /**
   * 获取好友列表
   * @link http://114.116.9.52:8301/doc.html#/default/好友操作类接口/friendListUsingPOST
   *
   * @returns 获取好友列表的响应
   */
  async list(pageNumber: number, pageSize: number, lastSyncTime?: number) {
    return this._client.postJSON<ResponseClientTime<ListResponse>>(`${this._pathPrefix}/list`, {
      userUid: session.userId,
      pageSize,
      pageNumber,
      lastSyncTime,
      IS_RETURN_CLIENT_TIME: true,
    })
  }

  /**
   * 同意添加好友
   * @link http://114.116.9.52:8301/doc.html#/default/好友操作类接口/friendReqVerifyUsingPOST
   *
   * @param friendUserUid 好友用户 ID
   * @param friendAddType 好友添加类型
   * @returns 同意添加好友的响应
   */
  async friendReqVerify(friendUserUid: string, friendAddType: FriendAddType = FriendAddType.ID_SEARCH) {
    return this._client.postJSON<FriendReqVerifyResponse>(`${this._pathPrefix}/friendReqVerify`, {
      friendUserUid,
      friendAddType,
      userUid: session.userId,
    })
  }

  /**
   * 删除好友
   * @link http://114.116.9.52:8301/doc.html#/default/好友操作类接口/deleteFriendUsingPOST
   *
   * @param friendUserUid 好友用户 ID
   * @param friendAddType 好友添加类型
   * @returns 删除好友的响应
   */
  async deleteFriend(
    friendUserUid: string,
    friendAddType: FriendAddType = FriendAddType.ID_SEARCH,
  ): Promise<DeleteFriendResponse> {
    return this._client.postJSON<DeleteFriendResponse>(`${this._pathPrefix}/deleteFriend`, {
      friendUserUid,
      friendAddType,
      userUid: session.userId,
    })
  }

  /**
   * 根据用户ID获取黑名单列表
   * @link http://114.116.9.52:8301/doc.html#/default/好友操作类接口/friendBlackListUsingPOST
   *
   * @returns 根据用户ID获取黑名单列表的响应
   */
  async friendBlockList(): Promise<FriendBlockListResponse> {
    return this._client.postJSON<FriendBlockListResponse>(`${this._pathPrefix}/friendBlackList`, {
      userUid: session.userId,
    })
  }

  /**
   * 加入/移除黑名单
   * @link http://114.116.9.52:8301/doc.html#/default/好友操作类接口/friendBlackUsingPOST
   *
   * @param friendUserUid 好友用户 ID
   * @param status 1 加入；2 移除
   * @returns 加入/移除黑名单的响应
   */
  async friendBlock(friendUserUid: EntityId, status: number): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/friendBlack`, {
      friendUserUid,
      status,
      userUid: session.userId,
    })
  }

  /**废弃
   * 删除好友邀请
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/好友操作类接口/deleteFriendReqUsingPOST
   *
   * @param friendUserUid 好友用户 ID
   * @param friendUserName  好友的账号名称
   * @returns 删除好友邀请的响应
   */
  async deleteInvitation(friendUserUid: string): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/deleteFriendReq`, {
      friendUserUid,
      userUid: session.userId,
    })
  }

  /**
   * 修改好友备注和描述
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/好友操作类接口/friendRemarkDescUsingPOST
   *
   * @param friendUserUid 好友用户 ID
   * @param descRemark 好友描述
   * @param remark 好友备注
   * @returns 修改好友备注和描述的响应
   */
  async updateFriendRemarksDescriptions(friendUserUid: string, descRemark: string, remark: string): Promise<boolean> {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/friendRemarkDesc`, {
      friendUserUid,
      descRemark,
      remark,
      userUid: session.userId,
    })
  }

  /**
   * 修改好友备注和描述
   * @link http://114.116.9.52:8301/doc.html#/zim-biz/好友操作类接口/friendRemarkDescUsingPOST
   *
   * @param friendUserUid 好友用户 ID
   * @param descRemark 好友描述
   * @param remark 好友备注
   * @returns 修改好友备注和描述的响应
   */
  getAllOnlineFriendIds({ pageNumber, pageSize }: { pageNumber: number; pageSize: number }) {
    return this._client.postJSON<AllOnlineFriendIdsResponseType>(`${this._pathPrefix}/onlineFriendIds`, {
      pageNumber,
      pageSize,
      userUid: session.userId,
    })
  }

  /**
   * 获取好友拉黑状态
   */
  getBlackState(friendUserUid: string) {
    return this._client.postJSON<boolean>(`${this._pathPrefix}/blackState`, {
      friendUserUid,
      userUid: session.userId,
    })
  }

  // 获取发现页列表
  async getDiscoveryList(): Promise<DiscoverPageItem[]> {
    return this._client.postJSON(`/discoverPage/selectDiscoverPage`, {})
  }
}
