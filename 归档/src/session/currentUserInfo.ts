import { store } from "./store"

// 设置用户信息
export const setCurrentUserInfo = (userInfo: {
  avatar: string
  userUID: string
  userName: string
  nickname: string
}) => {
  store.avatar = userInfo.avatar
  store.userId = userInfo.userUID
  store.username = userInfo.userName
  store.nickname = userInfo.nickname
}

// 清除用户信息
export const clearCurrentUserInfo = () => {
  store.avatar = undefined
  store.userId = undefined
  store.username = undefined
  store.nickname = undefined
}
