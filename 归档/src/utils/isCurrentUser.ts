import { session } from "~/session"

import { EntityId } from "./entity"

/**
 * 判断给定的用户 ID 是否等于当前用户的 ID。
 * @param {EntityId} userId - 与当前用户的 ID 进行比较的用户 ID。
 *
 * @returns {boolean} 如果给定的用户 ID 等于当前用户的 ID，则返回 true，否则返回 false。
 */
export const isCurrentUser = (userId: EntityId): boolean => {
  return userId === session.userId
}
