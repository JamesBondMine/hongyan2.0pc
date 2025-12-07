import type { PopupProps } from "~/system"
import type { Entity, EntityId } from "~/utils"

import { User } from "./user"

/**
 * Entity 弹窗属性
 */
export type EntityPopupProps = Partial<
  Pick<PopupProps, "anchorX" | "anchorY" | "offsetX" | "offsetY" | "placementX" | "placementY">
>

/**
 * Entity 弹窗
 */
export type EntityPopup<T> = { entity: Entity<T> | undefined } & EntityPopupProps

/**
 * Entity ID 弹窗
 */
export type EntityIdPopup = { id: EntityId } & EntityPopupProps

/**
 * 好有资料弹窗附加属性
 */
export type WithFriendProfileDialog = {
  hideBlock?: boolean
  hideDelete?: boolean
}

/**
 * FriendProfileDialog 弹窗
 */
export type FriendProfileDialogEntityIdPopup = EntityIdPopup & WithFriendProfileDialog

/**
 * FriendProfileDialog 弹窗
 */
export type FriendProfileDialogEntityPopup<T> = EntityPopup<T> & WithFriendProfileDialog

/**
 * 群公告 弹窗
 */
export type GroupNoticeEntityPopup<T> = EntityPopup<T> & WithFriendProfileDialog

export type MessageForwardEntityDialog<T> = EntityPopup<T> & WithFriendProfileDialog
