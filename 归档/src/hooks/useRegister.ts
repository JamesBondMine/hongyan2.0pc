import { useNavigate } from "react-router"

import { login } from "~/services"
import { TRegister } from "~/services/api"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

export const useRegister = () => {
  const flashToast = useFlashToast()
  const navigate = useNavigate()

  return async ({
    password,
    nickName,
    loginType,
    loginInfo,
    areaCode,
    code,
    inviteCode,
  }: Omit<TRegister, "encryptKey">) => {
    try {
      const res = await login.register({ password, nickName, loginType, loginInfo, areaCode, code, inviteCode })

      navigate("/")
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }
}
