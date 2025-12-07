import { Draft, produce } from "immer"

/**
 * 表示一个操作的接口。
 *
 * @template T - 可选，操作的有效载荷的类型。
 */
interface Action<T = any> {
  /**
   * 操作的类型。
   */
  type: string

  /**
   * 操作的有效载荷。
   */
  payload?: T
}

/**
 * 表示一个简单的状态管理器的类。
 *
 * @template T - 状态的类型。
 */
class Store<T> {
  private state: T
  private initialState: T
  private listeners: ((state: T) => void)[] = []
  private reducer: (state: Draft<T>, action: Action) => void

  /**
   * 创建一个新的 Store 实例。
   *
   * @param initialState - 初始状态。
   * @param reducer - 一个用于处理操作并更新状态的函数。
   */
  constructor(initialState: T, reducer: (state: Draft<T>, action: Action) => void) {
    this.state = initialState
    this.initialState = initialState
    this.reducer = reducer
  }

  /**
   * 获取当前状态。
   *
   * @returns 当前状态。
   */
  getState(): T {
    return this.state
  }

  /**
   * 订阅状态变化。
   *
   * @param listener - 当状态变化时要调用的回调函数。
   * @returns 取消订阅的函数。
   */
  subscribe(listener: (state: T) => void): () => void {
    this.listeners.push(listener)

    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener)
    }
  }

  /**
   * 分发一个操作以更新状态。
   *
   * @param action - 要分发的操作。
   */
  dispatch(action: Action): void {
    this.state = produce(this.state, (draft) => {
      this.reducer(draft, action)
    })
    this.notifyListeners()
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      listener(this.state)
    }
  }
  resetState(): void {
    this.state = this.initialState
  }
}

export { Store }
export type { Action }
