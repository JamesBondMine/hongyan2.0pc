import type { Response } from "./types"

/**
 * 一般错误类型
 */
export class GenericError<T> extends Error {
  /**
   * 错误代码
   */
  public readonly code: number

  /**
   * 构建一般错误
   *
   * @param payload 响应载荷
   */
  constructor({ code, message }: Omit<Response<T>, "data">) {
    super(`generic error: ${code}/${message}`)
    this.code = code
    this.message = message
  }
}
