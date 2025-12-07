import { useCallback } from "react"

import { useAppDispatch } from "~/store"
import { updateSendFileAddOrEditVisible } from "~/store/addOrEditSlice"

/**
 * 更新分享名片弹窗状态
 */
export const useUpdateSendFileAddOrEditVisible = () => {
  const dispatch = useAppDispatch()

  return useCallback((visible: boolean) => dispatch(updateSendFileAddOrEditVisible(visible)), [dispatch])
}
