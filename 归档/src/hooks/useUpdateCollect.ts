import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { useFetchCollectList } from "~/hooks"
import { TranslationKey } from "~/i18n"
import { collect } from "~/services"
import type { ChatCollectType } from "~/services/java/biz-sdk/CollectService"
import type { EntityId } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

interface MessageType extends Error {
  message: TranslationKey
}
/**
 * 返回用于收藏具体消息的函数
 *
 * @returns 用于收藏具体消息的函数
 */
export const useSaveCollect = () => {
  const { t } = useTranslation()

  const flashToast = useFlashToast()

  return useCallback(
    async (chatType: ChatCollectType, smsgId: EntityId) => {
      try {
        await collect.saveCollect(chatType, smsgId)

        flashToast(t("已收藏"))

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [t, flashToast],
  )
}

/**
 * 返回用于删除一个收藏的函数
 *
 * @returns 用于删除一个收藏的函数
 */
export const useDeleteCollect = () => {
  const { t } = useTranslation()
  const getCollectList = useFetchCollectList()

  const flashToast = useFlashToast()

  return useCallback(
    async (collectId: EntityId) => {
      try {
        await collect.deleteCollect(collectId)
        await getCollectList()

        flashToast(t("删除成功"))

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [t, flashToast],
  )
}
