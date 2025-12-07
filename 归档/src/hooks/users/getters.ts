import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"

import type { Invitation, User, UserPopup } from "~/entities"
import { ConversationContext } from "~/Provider/ConversationProvider"
import { session } from "~/session"
import { getUserById, useUserModel } from "~/StateManager"
import { useAppSelector, usersAdapter } from "~/store"
import {
  EntityId,
  getAllBlockedFriends,
  getAllFriendsDelete,
  getAllFriendsNoBlocked,
  getOneUserById,
  getRecursionAllUsers,
  mapEntityPopup,
  sortUsersByNickname,
} from "~/utils"

import { useAccountCancellations } from "../utils"

const { selectById } = usersAdapter.getSelectors()

/**
 * 返回所有好友
 * @param 黑名单状态
 * @returns 好友 或 undefined
 */
export const useGetAllFriends = (filterBlocked = false) => {
  // 获取前更新列表
  const users = useUserModel("users")
  const [allFriends, setAllFriends] = useState<User[]>([])

  useEffect(() => {
    getAllFriendsFromLocal()
  }, [users])

  async function getAllFriendsFromLocal() {
    try {
      const allUsers = Object.values(users)

      if (allUsers.length) {
        const friendList = allUsers.filter((user) => user.status === 1)

        if (!filterBlocked) return setAllFriends(friendList)

        const friendListNoBlocked = friendList.filter((user) => !user.blocked)

        return setAllFriends(friendListNoBlocked)
      }

      // 获取本地数据
      const res = filterBlocked ? await getAllFriendsNoBlocked() : await getRecursionAllUsers()

      if (res) {
        // 获取本地数据
        return setAllFriends(res)
      }

      return
    } catch (error) {
      console.log(error)

      return
    }
  }

  return allFriends
}

/**
 * 返回所有注销好友
 * @returns 注销好友 或 undefined
 */
export const useGetAllDeleteFriends = () => {
  const users = useUserModel("users")
  const [deleteFriends, setDeleteFriends] = useState<User[]>([])

  useEffect(() => {
    getAllDeleteFriends()
  }, [users])

  async function getAllDeleteFriends() {
    try {
      const friendsList = await getAllFriendsDelete()

      if (friendsList) {
        return setDeleteFriends(friendsList)
      }

      return
    } catch (error) {
      console.log(error)

      return
    }
  }

  return deleteFriends
}

/**
 * 根据 id 返回用户
 * @returns 用户 或 undefined
 */
export const useGetUserById = (id?: EntityId) => {
  // 获取前更新列表
  const users = useUserModel("users")
  const [user, setUser] = useState<User>()
  const _prevUserRef = useRef<User | undefined>()

  const isSameUser = (a?: User, b?: User) => {
    if (!a && !b) return true

    if (!a || !b) return false

    return (
      a.id === b.id &&
      a.nickname === b.nickname &&
      a.avatar === b.avatar &&
      a.blocked === b.blocked &&
      a.status === b.status &&
      a.username === b.username &&
      a.latestIp === b.latestIp &&
      a.latestArea === b.latestArea &&
      a.ugUuid === b.ugUuid &&
      a.onlineStatus === b.onlineStatus &&
      a.remarks === b.remarks
    )
  }

  useEffect(() => {
    getOneUserFromLocal()
  }, [id, users])

  async function getOneUserFromLocal() {
    try {
      if (!id) {
        _prevUserRef.current = undefined

        return setUser(undefined)
      }

      if (users[id]) {
        const u = users[id]

        if (!_prevUserRef.current || !isSameUser(_prevUserRef.current, u)) {
          _prevUserRef.current = u

          return setUser(u)
        }

        return
      }

      const resUser = await getOneUserById(id)

      if (resUser) {
        // 更新状态，仅在必要时更新引用
        if (!_prevUserRef.current || !isSameUser(_prevUserRef.current, resUser)) {
          _prevUserRef.current = resUser

          return setUser(resUser)
        }

        return
      }

      return
    } catch (error) {
      console.log(error)

      return
    }
  }

  return user
}

/**
 * 根据返回 state 用户
 *
 * @param id 用户 ID
 * @returns 用户或 undefined
 */
export const useUser = (id: EntityId | undefined) => {
  // return useUserModel("users")[id || ""]
  // return useUserModel("users").get(String(id))
  // useGetUserById(String(id))
  return useUserModel("users")[String(id)]
  // return useUserModel("users").get(String(id))
}

/**
 * 废弃
 * 返回通过 ID 读取用户的函数
 *
 * @returns 通过 ID 读取用户的函数
 */
export const useGetUser = () => {
  const state = useAppSelector((root) => root)

  return useCallback((id?: EntityId) => (id === undefined ? undefined : selectById(state.users, id)), [state.users])
}

/**
 * 废弃
 * 根据用户名返回用户
 *
 * @param username 用户名
 * @returns 用户或 undefined
 */
export const useUserByUsername = (username: string) =>
  useAppSelector((state) => Object.values(state.users.entities).find((user) => user?.username === username))

/**
 * 返回当前用户
 *
 * @returns 当前用户或 undefined
 */
// useAppSelector((state) => selectById(state.users, session.userId) as User)

// export const useCurrentUser = () => useUser(session.userId)
export const useCurrentUser = () => useGetUserById(session.userId)

/**
 * 返回用户搜索结果列表
 *
 * @returns 用户搜索结果列表或 undefined
 */
export const useSearchUsersResult = () => {
  const searchUsersResultIds = useUserModel("searchUsersResultId")

  return searchUsersResultIds?.map((id) => getUserById(id)).filter((user) => user !== undefined) as User[]
}

/**
 * 返回全局搜索结果列表
 *
 * @returns 全局搜索结果列表或 undefined
 */
export const useGlobalSearchResults = () => useAppSelector((state) => state.users.globalSearchResults)

/**
 * 返回发送好友请求对话框
 *
 * @returns 发送好友请求对话框或 undefined
 */
// popupModule.getState().sendInvitationDialog
export const useSendInvitationDialog = () =>
  useAppSelector<UserPopup | undefined>((state) => mapEntityPopup(state.users, "sendInvitationDialog"))

/**
 * 返回接受好友请求对话框
 *
 * @returns 接受好友请求对话框或 undefined
 */
export const useAcceptInvitationDialog = () =>
  useAppSelector<UserPopup | undefined>((state) => mapEntityPopup(state.users, "acceptInvitationDialog"))

/**
 * 返回黑名单列表好友 ID 列表
 *
 * @returns 黑名单列表好友 ID 列表
 */
export const useBlockListFriend = () => {
  // const friendsModule = useUserModel("blockUsers")

  // return Object.keys(friendsModule)

  // 获取所有黑名单好友
  const users = useUserModel("users")
  const [allBlockFriends, setAllBlockFriends] = useState<User[]>([])

  useEffect(() => {
    updateAllBlockFriends()
  }, [users])

  // 更新黑名单好友
  async function updateAllBlockFriends() {
    try {
      // 更新黑名单好友列表
      // await fetchBlockListFriends()
      const blockFriends = await getAllBlockedFriends()

      if (blockFriends) {
        return setAllBlockFriends(blockFriends)
      }

      return
    } catch (error) {
      console.log(error)

      return
    }
  }

  return allBlockFriends
}

/**
 * 获取好友列表的自定义 hook。
 *
 * @param {ModuleStateName} [moduleStateName] - 要使用的模块状态名称。可以是 "friends"、"users" 或 "blockUsers" 之一。
 * @returns {User[]} 好友列表。
 */
// export const useGetFriends = () => {
//   // const friendsModule = useUserModel("friends")
//   // const sortedFriends = useMemo(() => {
//   // Object.values(friendsModule)
//   // .filter((friend) => !friend.blocked) // 过滤掉 blocked 为 true 的朋友
//   // .sort((l: any, r: any) => initialLetter(l.nickname).localeCompare(initialLetter(r.nickname)))
//   // }, [])
//   const allFriends = useGetAllFriends()
//   const sortedFriends = useMemo(() => {
//     if (!allFriends) return []

//     return allFriends.sort((l: any, r: any) => initialLetter(l.nickname).localeCompare(initialLetter(r.nickname)))
//   }, [allFriends])

//   return sortedFriends
// }

/**
 * 返回好友列表
 *
 * @param filterBlocked 是否过滤黑名单用户
 * @returns 返回好友列表或 undefined
 */
export const useFriends = (filterBlocked?: boolean) => {
  // const friendsModule = useUserModel("friends")
  // const blockList = useBlockListFriend()
  // const sortedFriends = useMemo(() => {
  //   return Object.values(friendsModule)
  //     .filter((user) => {
  //       if (user === undefined) {
  //         return false
  //       }
  //       if (filterFriendsInBlockList) {
  //         return !blockList.includes(user.id)
  //       }
  //       return true
  //     })
  //     .sort((l, r) => initialLetter(l.nickname).localeCompare(initialLetter(r.nickname)))
  // }, [friendsModule, filterFriendsInBlockList, blockList])

  // return sortedFriends
  const allFriends = useGetAllFriends(filterBlocked)
  const sortedFriends = useMemo(() => {
    return sortUsersByNickname(allFriends)
  }, [allFriends])

  return sortedFriends
}
// TODO: 移动到 utils
/**
 * 返回邀请中对方的用户 ID
 *
 * @param invitation 邀请 entity
 * @returns 邀请中对方的用户 ID
 */
export const useInvitationPeerId = ({ fromUserUid, beUserUid }: Invitation) =>
  session?.userId === fromUserUid ? beUserUid : fromUserUid

/**
 * 返回邀请中对方的用户信息
 *
 * @param invitation 邀请 entity
 * @returns 邀请中对方的用户信息
 */
export const useInvitationPeer = (invitation: Invitation) =>
  session?.userId === invitation.fromUserUid
    ? {
        id: invitation.beUserUid,
        avatar: invitation.beUserAvatar,
        nickname: invitation.beUserNickname,
        disableStatus: invitation.beDisableStatus,
        roleName: invitation.roleName,
        roleId: invitation.beRoleId,
      }
    : {
        id: invitation.fromUserUid,
        avatar: invitation.fromUserAvatar,
        nickname: invitation.nickname,
        disableStatus: invitation.fromDisableStatus,
        roleName: invitation.roleName,
        roleId: invitation.fromRoleId,
      }

/**
 * 获取用户展示名称（展示优先顺序： 备注 | 昵称 | 用户名）
 */
export const useGetUserDisplayName = () => {
  const accountCancellations = useAccountCancellations()

  return (user?: User) => {
    if (!user) return ""

    const { remarks, nickname, username, name, disableStatus, isRobot } = user

    if (isRobot) {
      return username
    }

    return accountCancellations(disableStatus) ?? (remarks || nickname || username || name || "")
  }
}

/**
 * 获取好友的在线状态。
 *
 * @returns {Function} 一个接受一个可选参数（entityId）的函数，用于获取指定好友的在线状态。
 * @param {EntityId} [entityId] - 好友的唯一标识符。
 *
 * @returns {boolean} 如果好友在线，则返回true；否则返回false。如果未提供entityId，则始终返回false。
 */

// todo-不再使用
export const useGetFriendOnlineStatus = () => {
  const { friendOnlineStatusMap } = useContext(ConversationContext)

  return (entityId?: EntityId) => {
    return entityId ? friendOnlineStatusMap[entityId] : false
  }
}

/**
 * 返回通过 ID 读取某个好友的函数
 *
 * @returns 通过 ID 读取某个好友的函数
 */
export const useGetFriendUser = (id?: EntityId) => {
  const friends = useUserModel("friends")
  const getUser = useGetUserById(String(id))

  // const firstItem = useMemo(() => Object.values(friends).find((item) => item.id === id), [friends, id])
  const firstItem = useMemo(() => {
    if (!id) return

    const findFriend = friends[id]
    // const findFriend = friends.get(String(id))

    if (!findFriend) {
      return getUser
    }

    return findFriend
  }, [id])

  return firstItem
}
