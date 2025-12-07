import { useRequest } from "ahooks"

interface RequestResult<T> {
  success: boolean
  data: T
}

const cache: Record<string, any> = {}
export function useRequestWithCache<T, S>(reqFn: () => Promise<RequestResult<T>>, cacheKey?: string) {
  const { data, run } = useRequest<T, [S]>(async () => {
    const key = cacheKey || "channelAndLanguage"

    if (cache[key]) {
      return cache[key]
    }

    const result = await reqFn()

    if (result.success) {
      cache[key] = result.data

      return result.data
    }
  })

  return { data, run }
}
