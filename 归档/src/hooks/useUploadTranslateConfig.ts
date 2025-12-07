import { bizClient } from "~/services/java/clients"
import { conversationModule, MessageTranslateConfig, setSendMessageTranslateConfig } from "~/StateManager"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

export const useUploadTranslateConfig = () => {
  const flashToast = useFlashToast()

  return async (params: MessageTranslateConfig) => {
    try {
      const res = await bizClient.rawTranslate.uploadTranslateConfig(params)
      conversationModule.dispatch(setSendMessageTranslateConfig([params]))

      return res
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      return false
    }
  }
}
