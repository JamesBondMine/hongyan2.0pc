import { store } from "./store"

/**
 * 设置令牌，开启 session
 * @param token 令牌
 */
export const setToken = (token?: string) => {
  if (!token) {
    store.token = undefined

    return
  }

  store.token = token
}
