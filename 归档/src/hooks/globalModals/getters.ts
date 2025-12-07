import { useAppSelector } from "~/store"

export const useSendFileConfirmationModalVisible = () =>
  useAppSelector((state) => state.globalModals.sendFileConfirmationModalVisible)

export const useSendGroupQrCodeModalVisible = () =>
  useAppSelector((state) => state.globalModals.groupQrCodeModalVisible)
