import type { Message } from "~/entities"

/**
 * 获取收藏列表的函数
 *
 * @returns 收藏列表
 */
export type FetchCollectList = () => Promise<Message[]>
