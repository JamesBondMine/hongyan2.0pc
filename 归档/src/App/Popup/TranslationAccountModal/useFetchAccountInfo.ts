import { useEffect, useState } from "react"

import { useFlashToast } from "~/hooks"
import { bindAccountModal, closeTranslationAccountModal } from "~/hooks/useTranslationAccount"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { TranslationAccountEnum, usePopupModule } from "~/StateManager"
import { isShowErrorMessage } from "~/utils/service"

interface FetchPayload {
  account: string
  password: string
}

export function useFetchAccountInfo() {
  const [isHasAccountInfo, setIsHasAccountInfo] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState(false)
  const flashToast = useFlashToast()
  const status = usePopupModule("translationAccountModal")
  const fetchAccountInfo = async () => {
    if (!session.userId) {
      return
    }

    try {
      const res = await bizClient.translate.getAccountInfoRequest(session.userId)
      setIsHasAccountInfo(res ? true : false)
    } catch (error) {
      console.log(error)
    }
  }

  useEffect(() => {
    TranslationAccountEnum.LogIn === status && fetchAccountInfo()
    TranslationAccountEnum.Register === status && fetchAccountInfo()
  }, [status])

  const goUnbindAccount = async () => {
    // 判断是不是换绑账户的操作
    if (isHasAccountInfo) {
      try {
        await bizClient.translate.unbindAccountRequest(session.userId)
        setIsHasAccountInfo(false)
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return Promise.reject(false)
      }
    }

    return Promise.resolve(true)
  }

  // 注册
  const registerAccountHandler = async ({ account, password }: FetchPayload) => {
    setIsLoading(true)
    try {
      await goUnbindAccount()
      await bizClient.translate.registerAccountRequest(account, password)
      closeTranslationAccountModal()
      flashToast("注册成功")
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  // 登陆
  const bindAccountHandler = async ({ account, password }: FetchPayload) => {
    setIsLoading(true)

    try {
      await goUnbindAccount()
      await bizClient.translate.bindingAccountRequest(account, password)
      closeTranslationAccountModal()
      flashToast("绑定账户成功")
      bindAccountModal(true)
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  return {
    isLoading,
    registerAccountHandler,
    bindAccountHandler,
  }
}
