import { useCallback } from "react"

import { useAppDispatch } from "~/store"
import { fetchCollectList } from "~/thunks"

/**
 * 返回用于获取收藏列表的函数
 *
 * @returns 用于获取收藏列表的函数
 */
export const useFetchCollectList = () => {
  const dispatch = useAppDispatch()

  return useCallback(() => dispatch(fetchCollectList()), [dispatch])
}
