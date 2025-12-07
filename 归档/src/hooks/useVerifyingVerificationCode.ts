import { useTranslation } from "react-i18next"

import { login } from "~/services"
import { TVerificationCode } from "~/services/api"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

// 校验验证码
export const useVerifyingVerificationCode = () => {
  const flashToast = useFlashToast()
  const { t } = useTranslation()

  return async ({ loginInfo, loginType, code, type }: TVerificationCode) => {
    try {
      const res = await login.verificationCode({ loginInfo, loginType, code, type })

      if (!res) {
        flashToast(t("验证码错误"))

        return false
      }

      return true
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }
}
