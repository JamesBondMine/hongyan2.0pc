// 只为了方便sessionStorage的存值与取值，不会引起界面更新
// 如有需要，请使用ahooks中的useSessionStorage

export const mySessionStorage = {
  get: (key: string) => {
    const value = sessionStorage.getItem(key)

    return value && JSON.parse(value)
  },
  set: (key: string, value: unknown) => {
    sessionStorage.setItem(key, JSON.stringify(value))
  },
}
