import { debounce } from "lodash"
import { useMemo, useState } from "react"

/**
 * useInfiniteScroll Hook 的结果对象类型。
 * @template T - 数据的类型。
 */
type UseInfiniteScrollResult<T> = {
  visibleData: T[] // 可见数据的数组。
  loadMoreData: () => void // 加载更多数据的函数。
}

/**
 * 自定义 Hook，用于实现无限滚动加载。
 * @template T - 数据的类型。
 * @param {T[]} initialData - 初始数据数组。
 * @param {number} itemsPerPage - 每页显示的数据量。
 * @returns {UseInfiniteScrollResult<T>} - 包含可见数据和加载更多数据函数的结果对象。
 */
export const useInfiniteScroll = <T>(initialData: T[], itemsPerPage: number): UseInfiniteScrollResult<T> => {
  const [currentPage, setCurrentPage] = useState(1)

  const startIndex = 0
  const endIndex = useMemo(() => startIndex + currentPage * itemsPerPage, [currentPage, itemsPerPage, startIndex])

  const visibleData = useMemo(() => initialData.slice(startIndex, endIndex), [startIndex, endIndex, initialData])

  /**
   * 加载更多数据的函数。
   * 将下一页的数据追加到 visibleData 数组中。
   */
  const handleLoadMoreData = debounce((): void => {
    if (currentPage * itemsPerPage < initialData.length) {
      setCurrentPage((prevPage) => prevPage + 1)
    }
  }, 500)

  return {
    visibleData,
    loadMoreData: handleLoadMoreData,
  }
}
