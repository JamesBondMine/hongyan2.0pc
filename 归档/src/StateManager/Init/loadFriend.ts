import { users } from "~/services"

/**
 * 加载好友列表
 */
export const loadFriends = async () => {
  try {
    // await users.fetchFriends({ isFullyUpdate: true })
    await users.fetchFriends({})
  } catch (e) {
    console.error("加载好友列表异常", e)
  }
}
