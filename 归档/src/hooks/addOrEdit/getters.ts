import { useAppSelector } from "~/store"

export const useSendFileAddOrEditModalVisible = () =>
  useAppSelector((state) => state.addOrEdit.sendFileAddOrEditVisible)
