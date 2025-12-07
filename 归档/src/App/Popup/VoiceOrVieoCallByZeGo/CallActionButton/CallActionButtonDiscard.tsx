import { useTranslation } from "react-i18next"

import { ReactComponent as CancelIcon } from "./assets/icon-meeting-cancel.svg"
import { CallActionButton } from "./CallActionButton"

export const CallActionButtonDiscard = ({ onClick }: { onClick?: () => void }) => {
  const { t } = useTranslation()

  return (
    <CallActionButton
      title={t("挂断")}
      background="linear-gradient(135deg, #FF8080 0%, #FF7171 100%)"
      icon={<CancelIcon />}
      onClick={onClick}
    />
  )
}
