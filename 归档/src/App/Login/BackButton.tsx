import { useCallback } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import Storage from "store"

import { IconButton } from "~/components"

import { ReactComponent as BackIcon } from "./assets/icon-back.svg"

/**
 * 返回上一步按钮
 *
 * @returns 返回上一步按钮节点
 */
export const BackButton: React.FC = () => {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const onBackClick = useCallback(() => navigate(-1), [navigate])

  return (
    <IconButton iconNode={<BackIcon />} sx={{ typography: "larger", px: 0 }} onClick={onBackClick}>
      {t("返回")}
    </IconButton>
  )
}
