import { useEffect } from "react"
import { useTranslation } from "react-i18next"

import { IconButton } from "~/components"
import { useFlashToast } from "~/hooks"
import { popupModule, setTranslationAccountModal, TranslationAccountEnum, usePopupModel } from "~/StateManager"
import { Box, Grid, styled } from "~/system"
import { EntityId } from "~/utils/index"

import { ReactComponent as CloseIcon } from "./assets/icon-close.svg"

const PayButton = styled("span")({
  color: "#f00",
  marginLeft: "2px",
  cursor: "pointer",
  ":hover": {
    opacity: 0.6,
  },
})

interface IProps {
  currentConversationId: EntityId
}

// 余额不足提示框
export default function BalanceAlert(props: IProps) {
  const { currentConversationId } = props
  const { t } = useTranslation()
  const mode = usePopupModel("translationAccountModal")
  const toast = useFlashToast()

  useEffect(() => {
    if (mode === TranslationAccountEnum.Layer) {
      closeAlter()
    }
  }, [currentConversationId])

  const closeAlter = () => {
    popupModule.dispatch(setTranslationAccountModal(undefined))
  }

  return (
    <>
      {mode === TranslationAccountEnum.Layer ? (
        <Grid container p={15} mx={20} mt={10} bgcolor="#FFEAC2" fontSize={15} justifyContent="space-between">
          <Box
            sx={{
              flex: 1,
              textAlign: "center",
              color: "#666",
            }}
          >
            {t("当前账户字符余额不足，请充值后使用")}
            <PayButton onClick={() => toast(t("请联系客服"))}>{t("去充值")}</PayButton>
          </Box>
          <IconButton
            iconNode={<CloseIcon />}
            sx={{
              mr: 6,
              ":hover": {
                opacity: 0.8,
                color: "linkContainer.icon.activeColor",
                bgcolor: "linkContainer.icon.activeBgcolor",
              },
            }}
            onClick={closeAlter}
          />
        </Grid>
      ) : null}
    </>
  )
}
