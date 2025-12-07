import { useMemo, useState, type FC } from "react"
import { useTranslation } from "react-i18next"

import { Checkbox, Modal } from "~/components"
import { LAN, POLICY_URL } from "~/constant"
import { useLanguage, useStopPropagation } from "~/hooks"
import { LANG } from "~/i18n"
import { Box, Grid } from "~/system"
import { Iframe } from "~/system/iframe"

import { ReactComponent as CloseIcon } from "../assets/icon-close.svg"

interface PrivacyAgreementProps {
  showCheckbox?: boolean
  checked?: boolean
  onClick?: () => void
}

const PrivacyAgreement: FC<PrivacyAgreementProps> = ({ showCheckbox = true, checked, onClick }) => {
  const { t, i18n } = useTranslation()

  const [showType, setShowType] = useState<number>(-1)
  const [showModal, setShowModal] = useState<boolean>(false)

  const [sysLanguage] = useLanguage()

  const language = useMemo(() => {
    const currentLanguage = i18n?.language === "system" ? sysLanguage : i18n?.language

    if (currentLanguage === LANG.enUS || (currentLanguage !== LANG.zhCN && currentLanguage !== LANG.zhTW)) {
      return LAN.enUS
    } else if (currentLanguage === LANG.zhCN) {
      return LAN.zhCN
    } else {
      return LAN.zhTW
    }
  }, [i18n.language])

  const onClose = () => {
    setShowType(-1)
  }

  return (
    <>
      <Box
        mt={14}
        fontSize={12}
        color="#999"
        sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", cursor: "pointer" }}
      >
        {showCheckbox && <Checkbox flexShrink={0} width={12} height={12} checked={checked} onClick={onClick} />}
        <Box component="span" pl={3} whiteSpace="nowrap" onClick={onClick}>
          {t("我已阅读并同意")}
        </Box>
        <Box component="span" color="#4791FF" mx={4}>
          {t("服务协议")}
        </Box>
        {t("和")}
        <Box component="span" color="#4791FF" mx={4}>
          {t("隐私政策")}
        </Box>
      </Box>
      {(showType === 1 || showType === 2) && (
        <Modal
          placementX="CENTER"
          placementY="MIDDLE"
          style={{
            left: "50%",
            top: "50%",
            width: 340,
            height: 550,
            maxWidth: "80%",
            maxHeight: "80%",
          }}
          stopPropagation={false}
          p={15}
          onClickAway={onClose}
        >
          <Grid container justifyContent="flex-end" sx={{ cursor: "pointer" }} onClick={onClose}>
            <CloseIcon />
          </Grid>
          <Iframe
            src={`${POLICY_URL}/?showType=${showType}&lan=${language}`}
            width="100%"
            height="100%"
            sx={{
              border: "none",
            }}
          />
        </Modal>
      )}
    </>
  )
}

export default PrivacyAgreement
