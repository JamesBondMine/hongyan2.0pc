import { useTranslation } from "react-i18next"

import { useFlashToast } from "~/hooks"
// 错误边界
export const useHandleError = () => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const generateErrorHandler = (code: number) => {
    switch (code) {
      case 940001:
        flashToast(t("会话类型信息错误"))
        break
      case 940002:
        flashToast(t("标签名称长度不可超过8"))
        break
      case 940003:
        flashToast(t("标签不存在"))
        break
      case 940004:
        flashToast(t("无权删除"))
        break
      case 940005:
        flashToast(t("无权编辑"))
        break
      default:
      // flashToast(t("操作失败"))
    }
  }

  return { generateErrorHandler }
}
