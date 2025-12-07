/**
 * Session 对象
 */
export type Session = {
  token?: string
  userId?: string
  username?: string
  nickname?: string
  avatar?: string
}

/**
 * Session 储存
 */
export const store: Session = {}
