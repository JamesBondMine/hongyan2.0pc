import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { updateFriendRemarksDescriptions } from "~/services/java/users"
import type { EntityId } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

/**
 * 返回用于更新用户备注和描述的函数
 *
 * @returns 用于更新用户备注的函数
 */
export const useUpdateRemarksDescription = () => {
  const flashToast = useFlashToast()
  const { t } = useTranslation()

  return useCallback(
    async (userId: EntityId, description: string, remarks: string) => {
      try {
        const res = await updateFriendRemarksDescriptions(String(userId), remarks, description)

        if (!res) {
          flashToast(t("修改失败"))

          return
        }

        // 更新后不需要从新获取userInfo 因为服务端会在长链接推消息，更新user
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
    },
    [flashToast, t],
  )
}
