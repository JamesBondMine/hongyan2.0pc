import type { IUser, User } from "~/entities"
import { session } from "~/session"
import { fetchUserModel, fetchUser, userModule, getUserById } from "~/StateManager"
import { EntityId, getOneUserById } from "~/utils"

/**
 * 获取用户数据库对象存储实例。
 * @returns {ObjectStore<User>} 用户数据库对象存储实例。
 */
export const getUsersDatabase = () => session.objectStore<User>(session.userId, "users")

/**
 * 加载特定用户。
 * @param {Object} params - 加载用户的参数。
 * @param {EntityId} params.id - 用户的ID。
 * @param {boolean} [params.withFriend] - 是否加载用户的朋友信息（可选）。
 * @param {boolean} [params.isForce] - 是否强制更新用户信息（可选）。
 *
 * @returns {Promise<User | string>} 如果找到用户，将返回用户对象；如果未找到用户，将返回空字符串。
 */
export const loadUser = async ({
  id,
  withFriend,
  isForce,
}: {
  id: EntityId
  withFriend?: boolean
  isForce?: boolean
}) => {
  let userInfo: IUser | undefined

  if (!isForce) {
    userInfo = getUserById(id)

    if (userInfo) return userInfo

    userInfo = window.__ELECTRON_CONTEXT_DB_BRIDGE__ ? await getOneUserById(id) : await getUsersDatabase()?.getById(id)

    if (userInfo) {
      fetchUserModel({ id, user: userInfo, withFriend })

      return userInfo
    }
  }

  userInfo = await fetchUser(id, withFriend)

  return userInfo
}
