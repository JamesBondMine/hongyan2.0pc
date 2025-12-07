/**
 * 并发竞速请求，返回首个成功的响应结果
 * @template T - 响应结果的类型
 * @param {Promise<T>[]} promises - 包含多个 Promise 的数组
 * @returns {Promise<T>} - 首个成功的响应结果的 Promise 对象
 * @throws {Error} - 当全部请求失败时抛出异常
 */

// import { serverInterceptors, serverMessageInterceptors } from "./interceptorsResponse"

// export const racing = async <T>(promises: Promise<T>[], isHttp?: boolean): Promise<T> => {
//   try {
//     return await Promise.any(promises)
//   } catch (error: any) {
//     // 竞速失败，记录日志
//     isHttp
//       ? serverInterceptors("短链接竞速全部失败", JSON.stringify(error), true)
//       : serverMessageInterceptors(undefined, "长链接竞速全部失败", true)
//
//     const ERR_BAD_REQUEST = error.errors.every((err: any) => err.code === "ERR_BAD_REQUEST")
//
//     if (ERR_BAD_REQUEST) return { message: "企业号不存在", status: 404 } as T
//
//     throw new Error(isHttp ? "短链接竞速全部失败" : "长链接竞速全部失败")
//   }
// }

/**
 * 判断输入的内容是域名、IP地址还是ID
 * @param {string} input - 输入的内容
 *
 * @returns {string} 返回判断结果，可能的取值为 '域名'、'IP地址'、'ID' 或 '未知'
 */
export const determineInputType = (input: string) => {
  // 域名正则表达式
  const domainRegex = /^(?:[-A-Za-z0-9]+\.)+[A-Za-z]{2,}(?::[0-9]+)?$/

  // IP地址正则表达式
  const ipRegex = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}(?::[0-9]+)?$/

  if (domainRegex.test(input) || ipRegex.test(input)) return true

  return false
}
