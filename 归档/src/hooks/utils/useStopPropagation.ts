import React, { useCallback } from "react"

/**
 * 获取阻止事件进一步传播的函数
 *
 * @param callback 返回的 handler 所需要执行的回调函数
 * @returns 阻止事件进一步传播的函数
 */
// export const useStopPropagation = <
//   T extends Event | React.UIEvent | React.MouseEvent | React.KeyboardEvent | React.FocusEvent | null,
// >(
//   callback?: (event: T, ...rest: any) => void,
// ): ((e: T, ...rest: any) => void) => {
//   return useCallback(
//     (e: T, ...rest) => {
//       e?.stopPropagation()
//       callback && callback(e, ...rest)
//     },
//     [callback],
//   )
// }

type Events = Event | React.UIEvent | React.MouseEvent | React.KeyboardEvent | React.FocusEvent | any

export const useStopPropagation = (callback?: (event: Events, ...rest: any) => void) => {
  return (e: Events, ...rest: any[]) => {
    e?.stopPropagation()
    callback && callback(e, ...rest)
  }
}
