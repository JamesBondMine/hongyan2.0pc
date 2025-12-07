import { useCallback, useEffect, useState } from "react"

/**
 * 带状态的模块类型。
 * @template T - 模块状态类型。
 */
type ModuleWithState<T> = {
  /** 根据名称获取状态 */
  getState(): T

  /** 订阅状态变化，返回取消订阅的函数 */
  subscribe(listener: (state: T) => void): () => void
}

/**
 * 使用给定的模块实例和名称获取模块的状态。
 *
 * @template T - 模块的状态类型。
 * @template K - 要获取的状态的名称的类型。
 * @param moduleInstance - 要使用的模块实例。
 * @param name - 要获取的状态的名称。
 *
 * @returns 返回所请求的状态。
 */
export const useModuleState = <T>(moduleInstance: ModuleWithState<T>): T => {
  const [, setUpdate] = useState(0)

  const update = useCallback(() => {
    setUpdate((prevUpdate) => prevUpdate + 1)
  }, [])

  useEffect(() => {
    const unsubscribe = moduleInstance.subscribe(update)

    return () => {
      unsubscribe()
    }
  }, [moduleInstance, update])

  return moduleInstance.getState()
}
