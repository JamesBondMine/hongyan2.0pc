import { collectAdapter, useAppDispatch, useAppSelector } from "~/store"
import { fetchCollectList } from "~/thunks"

const { selectAll } = collectAdapter.getSelectors()

export const useCollectList = () => useAppSelector((state) => selectAll(state.collect))

/**
 * 返回用于获取收藏列表的函数
 *
 * @returns 用于获取收藏列表的函数
 */
export const useFetchCollectList = () => {
  const dispatch = useAppDispatch()

  return () => dispatch(fetchCollectList())
}
