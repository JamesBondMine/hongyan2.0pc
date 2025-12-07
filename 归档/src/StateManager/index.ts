export * from "./Init"
export * from "./Popup"
export * from "./conversations"
export * from "./groups"
export * from "./messages"
export * from "./users"
export * from "./hooks"

// TODO：这个方法目前我不想使用，如果认为好用可以使用
export function createAction<T>(type: string, payload: T) {
  return { type, payload }
}
