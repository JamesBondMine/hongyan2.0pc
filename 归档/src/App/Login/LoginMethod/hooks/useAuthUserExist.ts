import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { useFlashToast } from "~/hooks"
import { login } from "~/services"
//CheckUserExistsFunctionResponse
import { CheckUserExistsFunctionResponse, EUsernameType } from "~/services/api"
import { isShowErrorMessage } from "~/utils/service"

export const useAuthUserExist = (isFlash = true) => {
  const flashToast = useFlashToast()
  const { t } = useTranslation()

  return useCallback(
    async (account: string, loginType: EUsernameType, areaCode = "0") => {
      try {
        const userExist: CheckUserExistsFunctionResponse = await login.checkUserExist(account, loginType, areaCode)

        if (userExist?.userExit) {
          return userExist
        } else if (isFlash) {
          flashToast(t("该用户不存在～"))

          return userExist
        }
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return error.message
      }
    },
    [flashToast, isFlash],
  )
}
