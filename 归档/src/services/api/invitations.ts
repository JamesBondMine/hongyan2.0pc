/**
 * 发送好友邀请的函数
 *
 * @param paramUserId 用户 ID 参数
 */
export type SendInvitationFunction = (paramUserId: string) => Promise<void>

/**
 * 抓取好友邀请列表的函数
 *
 * @returns 抓取到的好友邀请列表
 */
export type FetchInvitationsFunction = (pageNumber?: number, pageSize?: number) => Promise<void>

/**
 * 接受好友邀请的函数
 *
 * @param paramUserId 用户 ID 参数
 */
export type AcceptInvitationFunction = (paramUserId: string) => Promise<void>
