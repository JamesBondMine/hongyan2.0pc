import { FriendReqListResponseItem } from "~/services/java/biz-sdk/FriendService"
import type { Entity, EntityId } from "~/utils"

/**
 * 好友邀请状态
 */
export type InvitationStatus =
  | "ACCEPTED" // 已接受邀请
  | "EXPIRED" // 邀请已过期
  | "SENT" // 已发送邀请（发出，未过期）
  | "PENDING" // 等待确认中（收到，未过期）

/**
 * 好友邀请 entity
 */

// export type Invitation = Entity<{
//   fromId: EntityId
//   toId: EntityId
//   expiredAt: number
//   accepted: boolean
// sendTimeAt: number
// }>

// export type Invitation = FriendReqListResponseItem & { isRead?: boolean, isShow?: boolean }
export type Invitation = Entity<FriendReqListResponseItem & { readTime?: string; delTime?: string }>
