import { useTranslation } from "react-i18next"

import { UserDisableStatus } from "~/entities"

export const useAccountCancellations = () => {
  const { t } = useTranslation()

  return (type?: UserDisableStatus) => {
    if (!type) return

    switch (type) {
      case UserDisableStatus.ACCOUNT_CANCELLATIONS:
        return t("该用户已注销")
      default:
        return null
    }
  }
}
