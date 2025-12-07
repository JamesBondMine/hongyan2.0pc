import { useCallback } from "react"

import { useAppDispatch } from "~/store"
import { updateSendFileCustomLinkVisible } from "~/store/customLinkSlice"

/**
 * 更新分享名片弹窗状态
 */
export const useUpdateSendFileCostomLinkVisible = () => {
  const dispatch = useAppDispatch()

  return useCallback((visible: boolean) => dispatch(updateSendFileCustomLinkVisible(visible)), [dispatch])
}
