import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { useFlashToast } from "~/hooks"
import { login } from "~/services"
import { EUsernameType, EVerificationCodeType } from "~/services/api"
import { isShowErrorMessage } from "~/utils/service"

import { useAuthUserExist } from "./useAuthUserExist"

export type TSendVerificationCode = {
  verificationCodeType: EVerificationCodeType
  account: string
  loginType: EUsernameType
  areaCode?: string
}

export const useSendVerificationCode = () => {
  const flashToast = useFlashToast()
  const authUserExist = useAuthUserExist()
  const { t } = useTranslation()

  return useCallback(
    async ({ verificationCodeType, account, loginType, areaCode }: TSendVerificationCode) => {
      try {
        if (verificationCodeType === EVerificationCodeType.LOGIN) {
          if (!(await authUserExist(account, loginType, areaCode))) {
            return
          }
        }

        const res = await login.accountSendVerificationCode({
          verificationCodeType,
          loginInfo: account,
          loginType,
          areaCode,
        })

        if (!res) return false

        flashToast(t("验证码已发送"))

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
    },
    [authUserExist, flashToast],
  )
}
