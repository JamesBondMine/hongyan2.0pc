import type { RawQuickApplication, User } from "~/entities"
import type { EntityId } from "~/utils"

import { CreateParams } from "../java/user-sdk/QuickApplicationsService"

/**
 * 抓取用户的函数
 *
 * @param paramUserId 用户名 ID 参数
 * @param withFriend 是否包括好友
 * @returns 抓取到的用户
 */
export type FetchUserFunction = (paramUserId: EntityId, withFriend?: boolean) => Promise<User>

/**
 * 更新用户昵称
 *
 * @param nickname 昵称
 */
export type UpdateNicknameFunction = (nickname: string) => Promise<void>

/**
 * 更新用户头像
 *
 * @param avatar 头像文件
 */
export type UpdateAvatarFunction = (avatar: File) => Promise<void>

/**
 * 通过关键词搜索用户的函数
 *
 * @param paramKeyword
 * @returns 搜索到的用户列表
 */
export type SearchUsersByKeywordFunction = (paramKeyword: string) => Promise<void | "self">

export type PaginationType = {
  pageSize?: number
  pageNumber?: number
  isFullyUpdate?: boolean // 是否全量更新 fullyUpdate
  syncTime?: number // 增量时间
}
/**
 * 抓取好友 列表的函数
 *
 * @returns 抓取到的好友 列表
 */
export type FetchFriendsFunction = ({ pageSize, pageNumber }: PaginationType) => Promise<void>

/**
 * 删除好友的函数
 *
 * @param paramUserId 好友的用户 ID 参数
 */
export type DeleteFriendFunction = (paramUserId: string) => Promise<void>

/**
 * 抓取黑名单好友 ID 列表的函数
 *
 */
export type FetchBlockListFunction = () => Promise<void>

/**
 * 黑名单列表添加/移除好友的函数
 *
 * @param paramUserId 好友的用户 ID 参数
 * @param addOrRemove 添加/移除
 */
export type addOrRemoveFromBlockListFunction = (paramUserId: EntityId, addOrRemove: boolean) => Promise<void>

/*
 * @param paramDescRemarks 好友描述
 * @param paramUserId 好友的用户 ID 参数
 * @param paramRemarks 好友备注
 */
export type UpdateFriendRemarksDescriptionsFunction = (
  paramUserId: string,
  paramDescRemarks: string,
  paramRemarks: string,
) => Promise<boolean>

export type CreateQuickApplicationsFunction = ({
  avatar,
  url,
  name,
  password,
  isOpenPassword,
}: CreateParams) => Promise<RawQuickApplication & { isCreateSuccess: boolean }>

export type QuickApplicationsListFunction = ({ pageNumber, pageSize }: PaginationType) => Promise<RawQuickApplication[]>

export type DeleteQuickApplicationsFunction = (id: EntityId) => Promise<{ id: EntityId; isDeletedSuccess: boolean }>
