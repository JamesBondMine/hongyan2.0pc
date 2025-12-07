import { useAppSelector } from "~/store"

export const useSendFileCustomLinkModalVisible = () =>
  useAppSelector((state) => state.customLinks.sendFilecustomLinkVisible)
