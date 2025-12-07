import { Groupings } from "~/entities"
import { GroupCallParticipant, RtcConnection } from "~/proto"
import { BaseService, Client, ResponseClientTime } from "~/services/java/base"
import { session } from "~/session"
import { getOneSyncTime } from "~/utils"

export type GroupCallAcceptResponse = {
  hash: string
  participants: GroupCallParticipant[]
  connection: RtcConnection
}

export class GroupingService extends BaseService {
  constructor(client: Client) {
    super(client, "userGroup")
  }

  /**
   * 分组列表查询
   * @link http://114.116.9.52:8301/doc.html#/default/好友操作类接口/friendReqListUsingPOST
   *
   * @returns 分组列表查询的响应
   */
  async groupingReqList() {
    const userLatestUpdateTime = await getOneSyncTime("friendGroup")

    return this._client.postJSON<ResponseClientTime<Groupings[]>>(`${this._pathPrefix}/selectUserGroup`, {
      userUid: session.userId,
      lastSyncTime: Number(userLatestUpdateTime) || undefined,
      IS_RETURN_CLIENT_TIME: true,
    })
  }

  // 新建分组
  async addGrouping(ugName: string): Promise<Groupings> {
    return this._client.postJSON(`${this._pathPrefix}/createUserGroup`, {
      userUid: session.userId,
      ugName,
    })
  }
  // 更新分组
  async updateGrouping({ ugName, ugUuid }: { ugName: string; ugUuid: string }): Promise<Groupings> {
    return this._client.postJSON(`${this._pathPrefix}/updateUserGroup`, {
      userUid: session.userId,
      ugName,
      ugUuid,
    })
  }

  // 删除分组
  async deleteGroupings({ ugUuid }: { ugUuid: string }) {
    return this._client.postJSON(`${this._pathPrefix}/deleteUserGroup`, {
      userUid: session.userId,
      ugUuid,
    })
  }
  // 更改用户分组
  async updateUserGrouping({ uguUgUuid, uguUserUid }: { uguUgUuid: string; uguUserUid: string }) {
    return this._client.postJSON(`/userGroupUser/updateUserGroupUser`, {
      userUid: session.userId,
      uguUgUuid,
      uguUserUid,
    })
  }
}
