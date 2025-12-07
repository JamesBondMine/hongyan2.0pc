import { useBoolean } from "ahooks"
import { useMemo } from "react"

/**
 * 切片数据 Hook，返回指定长度的切片数据和是否展开所有数据的状态管理方法
 * @param data 数据源
 * @param sliceLength 切片长度
 * @param startIndex 切片起始索引，默认为 0
 * @returns 切片数据和状态管理方法
 */
export const useSliceData = <T>(data: T[], sliceLength: number, startIndex = 0) => {
  const [isExpandAll, { setTrue: expandAll }] = useBoolean(false)

  /**
   * 切片后的数据，根据 isExpandAll 状态控制展开所有数据或仅展示指定长度数据
   */
  const slicedData: T[] = useMemo(
    () => data?.slice(startIndex, isExpandAll ? data.length : startIndex + sliceLength),
    [data, isExpandAll, sliceLength, startIndex],
  )

  return [slicedData, { isExpandAll, expandAll }] as const
}
