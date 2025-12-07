import { useCallback } from "react"

import { useAppDispatch } from "~/store"
import { updateSendFileConfirmationModalVisible, updateShareGroupQrCodeModalVisible } from "~/store/globalModalSlice"

/**
 * 更新分享名片弹窗状态
 */
export const useUpdateShareSelectionModalVisible = () => {
  const dispatch = useAppDispatch()

  return useCallback((visible: boolean) => dispatch(updateSendFileConfirmationModalVisible(visible)), [dispatch])
}

/**
 * 更新分享群二维码弹窗状态
 */
export const useUpdateShareGroupQrCodeModalVisible = () => {
  const dispatch = useAppDispatch()

  return useCallback((visible: boolean) => dispatch(updateShareGroupQrCodeModalVisible(visible)), [dispatch])
}
