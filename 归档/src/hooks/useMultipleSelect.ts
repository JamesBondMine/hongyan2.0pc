import { useTranslation } from "react-i18next"

import {
  resetSelectedMessages,
  updateMultipleDeepLength,
  updateMultipleDeleteModalVisible,
  updateMultipleRewardType,
  updateMultipleSelectVisible,
  updateSelectedMessages,
  useAppDispatch,
  useAppSelector,
} from "~/store"
import { MultipleRewardType, NormalMessage } from "~/utils/types"

import { useFlashToast } from "./toasts"

export const useMultipleSelectVisible = () => useAppSelector((state) => state.multipleSelect.multipleSelectVisible)
export const useMultipleDeleteModalVisible = () =>
  useAppSelector((state) => state.multipleSelect.multipleDeleteModalVisible)
export const useMultipleSelectedMessages = () => useAppSelector((state) => state.multipleSelect.selectedMessages)
export const useMultipleRewardType = () => useAppSelector((state) => state.multipleSelect.multipleRewardType)
export const useMultipleDeepLength = () => useAppSelector((state) => state.multipleSelect.multipleDeepLength || 0)

export const useUpdateMultipleSelectVisible = () => {
  const dispatch = useAppDispatch()
  const resetSelectedMessages = useResetSelectedMessages()

  return (visible: boolean) => {
    dispatch(updateMultipleSelectVisible(visible))

    if (!visible) resetSelectedMessages()
  }
}
export const useUpdateSelectedMessages = () => {
  const dispatch = useAppDispatch()
  const checkSelectedLimit = useLimitSelectCount()

  return (message: NormalMessage, checked: boolean) => {
    if (checked && !checkSelectedLimit()) {
      return
    }

    dispatch(updateSelectedMessages({ message, checked }))
  }
}
export const useUpdateMultipleDeleteModalVisible = () => {
  const dispatch = useAppDispatch()

  return (visible: boolean) => {
    dispatch(updateMultipleDeleteModalVisible(visible))
  }
}

export const useLimitSelectCount = () => {
  const messages = useMultipleSelectedMessages()
  const flashToast = useFlashToast()
  const { t } = useTranslation()

  return () => {
    if (Object.values(messages).length >= 100) {
      flashToast(t("最多选择100条消息"))

      return false
    }

    return true
  }
}

export const useUpdateMultipleRewardType = () => {
  const dispatch = useAppDispatch()

  return (multipleRewardType: MultipleRewardType) => {
    dispatch(updateMultipleRewardType(multipleRewardType))
  }
}

export const useUpdateMultipleDeepLength = () => {
  const dispatch = useAppDispatch()

  return (deep: number) => {
    dispatch(updateMultipleDeepLength(deep))
  }
}

export const useResetSelectedMessages = () => {
  const dispatch = useAppDispatch()

  return (messages?: NormalMessage[]) => {
    dispatch(resetSelectedMessages(messages))
  }
}
