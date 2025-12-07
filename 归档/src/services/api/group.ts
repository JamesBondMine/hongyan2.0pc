import type { Group, GroupMember, GroupNotifications, IGroupChat } from "~/entities"
import { PaginationType } from "~/services/api/users"
import type { GroupAllForbidState } from "~/services/java/biz-sdk/GroupService"
import type { EntityId } from "~/utils"

/**
 * 抓取群组列表的函数
 *
 * @returns 抓取到的群组列表
 */
export type FetchGroupsFunction = (params: PaginationType) => Promise<{
  groups: IGroupChat[]
  deletedGroups: IGroupChat[]
  clientTime: string
}>

/**
 * 抓取群组的函数
 *
 * @param paramGroupId 群组 ID 参数
 * @returns 抓取到的群组
 */
export type FetchGroupFunction = (paramGroupId: EntityId) => Promise<Group | undefined>

/**
 * 抓取群组成员信息
 *
 * @param paramGroupId 群组 ID 参数
 * @param paramUserId 用户 ID 参数
 * @returns 抓取到的群组成员信息
 */
export type FetchGroupMemberFunction = (paramGroupId: EntityId, paramUserId: EntityId) => Promise<GroupMember>

/**
 * 抓取群组成员列表的函数
 *
 * @param paramGroupId 群组 ID 参数
 * @returns 抓取到的群组成员列表
 */
export type FetchGroupMembersFunction = (paramGroupId: EntityId) => Promise<GroupMember[]>

/**
 * 群组禁言信息
 */
export type GroupMutedInfo = {
  groupMuted: boolean
  remainingTime: number
}

/**
 * 检查当前群组是否被禁言的函数
 *
 * @param paramGroupId 群组 ID 参数
 * @returns 群组禁言信息
 */
export type IsMutedInGroupFunction = (paramGroupId: EntityId, userId?: EntityId) => Promise<GroupMutedInfo>

/**
 * 获取群内所有禁言成员列表
 * @param groupId 	群组ID
 * @returns 群内所有禁言成员列表
 */
export type FindGroupAllForbid = (groupId: EntityId) => Promise<GroupAllForbidState[]>

/**
 * 创建群组的函数
 *
 * @param paramMemberIds 群组成员 ID 列表
 * @returns 群组 ID
 */
export type paramMembers = {
  nickname: string
  id: string
}
export type CreateGroupFunction = (paramMember: paramMembers[]) => Promise<EntityId>

/**
 * 邀请群组成员的函数
 *
 * @param paramGroupId 群组 ID
 * @param paramMemberIds 群组成员 ID 列表
 * @returns 是否邀请群成员成功
 */
export type InviteGroupMembersFunction = (
  paramGroupId: EntityId,
  paramMemberIds: EntityId[],
  inviteDesc?: string,
) => Promise<boolean>

/**
 * 移除群组成员的函数
 *
 * @param paramGroupId 群组 ID
 * @param paramMemberIds 群组成员 ID 列表
 * @returns 是否移除群成员成功
 */
export type RemoveGroupMembersFunction = (
  paramGroupId: EntityId,
  paramMemberIds: EntityId[],
  setDelMemberMsg: boolean,
) => Promise<boolean>

/**
 * 创建群公告的函数
 *
 * @param paramNoticeId 群公告Id
 * @param paramGroupId 群组ID
 * @param paramNoticeContent 群公告内容
 * @param paramStatus 是否置顶 （1：置顶，0：取消置顶）
 * @returns 群公告是否创建成功
 */
export type CreateGroupNoticeFunction = (
  paramGroupId: EntityId,
  paramNoticeContent: string,
  paramTranslateContent: string,
  paramStatus: number,
) => Promise<boolean>

/**
 * 删除群公告的函数
 *
 * @param paramGroupId 群组 ID
 * @param paramNoticeId 群公告 ID
 * @returns 是否删除群公告成功
 */
export type DeleteGroupNoticeFunction = (paramGroupId: EntityId, paramNoticeId: EntityId) => Promise<boolean>

/**
 * 更新群公告的函数
 *
 * @param paramNoticeId 群公告Id
 * @param paramGroupId 群组ID
 * @param paramNoticeContent 群公告内容
 * @param paramStatus 是否置顶 （1：置顶，0：取消置顶）
 * @returns 群公告是否更新成功
 */
export type UpdateGroupNoticeFunction = (
  paramGroupId: EntityId,
  paramNoticeId: EntityId,
  paramNoticeContent: string,
  paramTranslateContent: string,
  paramStatus: number,
) => Promise<boolean>

/**
 * 修改群组头像的函数
 *
 * @param paramGroupId 群组 ID
 * @param avatar 头像文件
 * @returns 是否成功
 */
export type UpdateGroupAvatarFunction = (paramGroupId: EntityId, avatar: File) => Promise<boolean>

/**
 * 修改群组名称的函数
 *
 * @param paramGroupId 群组 ID
 * @param paramGroupName 群组名称
 * @returns 是否成功
 */
export type UpdateGroupNameFunction = (paramGroupId: EntityId, paramGroupName: string) => Promise<boolean>

/**
 * 修改群昵称的函数
 *
 * @param paramGroupId 群组 ID
 * @param paramGroupNickname 群昵称
 * @returns 是否成功
 */
export type UpdateGroupNicknameFunction = (paramGroupId: EntityId, paramGroupNickname: string) => Promise<boolean>

/**
 * 设置/取消群管理员
 * @param groupId 群组 ID
 * @param groupMemberUidList 要设置/取消管理员身份的群成员 ID
 * @param operationType 操作类型，1:添加管理员，2:取消管理员
 * @returns 是否成功
 */
export type GroupAdminMember = (groupId: EntityId, groupMemberUidList: EntityId[], admin: boolean) => Promise<boolean>

/**
 * 退出群组的函数
 *
 * @param paramGroupId 群组 ID
 * @returns 是否成功
 */
export type QuitGroupFunction = (paramGroupId: EntityId) => Promise<boolean>

/**
 * 解散群组的函数
 *
 * @param paramGroupId 群组 ID
 * @returns 是否成功
 */
export type DisbandGroupFunction = (paramGroupId: EntityId) => Promise<boolean>

/**
 * 转让群主的函数
 *
 * @param paramGroupId 群组 ID
 * @param paramOwnerUid 新群主用户 ID
 * @returns 是否成功
 */
export type TransferGroupOwnerFunction = (paramGroupId: EntityId, paramOwnerUid: EntityId) => Promise<boolean>

/**
 * 是否开启全员禁言的函数
 *
 * @param groupId 群组 ID
 * @param operationType 是否开启禁言[1:开启,0:关闭]
 * @returns 是否成功
 */
export type GroupForbidSendMsgFunction = (paramGroupId: EntityId, operationType: boolean) => Promise<boolean>

/**
 * 抓取群通知列表的函数
 *
 * @returns 抓取到的群通知列表
 */
export type FetchGroupNotificationsFunction = () => Promise<void>

/**
 * 同意入群的函数
 * @param groupId 群组 ID 参数
 * @param status 审核状态 参数
 * @param memreqUuid 唯一  ID 参数
 *
 *
 */
export type AcceptGroupFunction = (groupId: string, status: number, memreqUuid: string) => Promise<void>
