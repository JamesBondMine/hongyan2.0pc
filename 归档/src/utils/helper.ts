export type Maybe<T> = T | undefined | null
export type PromiseWithMaybe<T> = Promise<Maybe<T>>

export const nextTick = (fn: () => void) => Promise.resolve().then(fn)

export const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))
