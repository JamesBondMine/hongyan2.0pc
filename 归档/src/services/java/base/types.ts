/**
 * 设备
 */
export type Device = "ANDROID" | "IOS" | "WEB" | "IOT" | "PC" | "WINDOWS" | "MAC"

/**
 * 响应载荷
 */
export type Response<T> = {
  code: number
  data: T
  message: string
}
