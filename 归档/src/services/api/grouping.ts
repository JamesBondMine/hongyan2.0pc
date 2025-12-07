import type { Groupings } from "~/entities"

/**
 * 抓取群组列表的函数
 *
 * @returns 抓取到的群组列表
 */
export type FetchGroupingsFunction = () => Promise<Groupings[]>

/**
 * 新建分组的函数
 *
 * @returns 新建分组列表
 */
export type AddGroupingsFunction = (params: string) => Promise<Groupings | null>

/**
 * 更新分组的函数
 *
 * @returns 更新分组
 */
export type UpdateGroupingsFunction = (groupingObj: { ugType: string; ugName: string; ugUuid: string }) => Promise<void>

/**
 * 删除分组的函数
 *
 * @returns 删除分组
 */
export type DeleteGroupingsFunction = (groupingObj: { ugUuid: string }) => Promise<void>

/**
 * 更改用户分组的函数
 *
 * @returns 删除分组
 */
export type UpdateUserGroupingsFunction = (groupingObj: { uguUgUuid: string; uguUserUid: string }) => Promise<void>
