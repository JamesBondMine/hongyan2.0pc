import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { useFlashToast } from "./toasts"

export const useCopyText = () => {
  const flashToast = useFlashToast()
  const { t } = useTranslation()

  return useCallback(async (text: string) => {
    if (!text) return

    try {
      await navigator.clipboard.writeText(text)
      flashToast(t("复制成功"))
    } catch (error) {
      flashToast(t("复制失败"))
      console.log("复制失败:", error)
    }
  }, [])
}
