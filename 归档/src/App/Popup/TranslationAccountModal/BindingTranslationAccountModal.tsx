import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button, OuterShellTitleClose } from "~/components"
import NewFormInput from "~/components/NewFormInput"
import { useFlashToast, useIsMobileSize } from "~/hooks"
import { closeTranslationAccountModal as onCancelModal } from "~/hooks/useTranslationAccount"
import { popupModule, setTranslationAccountModal, TranslationAccountEnum } from "~/StateManager"
import { Grid } from "~/system"

import { ButtonLoading } from "./ButtonLoading"
import { labelFontStyle } from "./comment"
import { useFetchAccountInfo } from "./useFetchAccountInfo"

export function BindingTranslationAccountModal() {
  const { t } = useTranslation()

  const [account, setAccount] = useState("")
  const [password, setPassword] = useState("")

  const flashToast = useFlashToast()
  const isMobile = useIsMobileSize()
  const { isLoading, bindAccountHandler } = useFetchAccountInfo()

  function goRegister() {
    popupModule.dispatch(setTranslationAccountModal(TranslationAccountEnum.Register))
  }

  const goLoginBinding = async () => {
    if (!account) {
      flashToast(t("请输入账号"))

      return
    }

    if (!password) {
      flashToast(t("请输入密码"))

      return
    }

    bindAccountHandler({ account, password })
  }

  return (
    <OuterShellTitleClose title={t("绑定账户")} onCancel={onCancelModal} width={isMobile ? 280 : 450}>
      {isLoading && <ButtonLoading />}
      <Grid mt={18} container flexDirection={"column"} px={isMobile ? 10 : 0}>
        <Grid container justifyContent={"center"}>
          <Grid mr={20} sx={labelFontStyle} style={{ marginRight: isMobile ? 0 : 20 }}>
            {t("账号")}
          </Grid>
          <Grid width={isMobile ? 190 : 300}>
            <NewFormInput
              placeholder={t("请输入账号")}
              value={account}
              onChange={(val) => setAccount(val)}
              minLength={6}
              maxLength={20}
            />
          </Grid>
        </Grid>
        <Grid container justifyContent={"center"} alignItems={"baseline"} mt={10}>
          <Grid mr={20} sx={labelFontStyle} style={{ marginRight: isMobile ? 0 : 20 }}>
            {t("密码")}
          </Grid>
          <Grid width={isMobile ? 190 : 300}>
            <Grid>
              <NewFormInput
                placeholder={t("请输入密码")}
                type="password"
                value={password}
                onChange={(val) => setPassword(val)}
                minLength={6}
                maxLength={20}
              />
            </Grid>
            <Grid
              width={300}
              mt={10}
              sx={{
                fontSize: "smaller.fontSize",
                color: "searchInput.foregroundInputPlaceholder",
              }}
            >
              {t("还未拥有账户")}
              <Grid
                sx={{
                  color: "avatar.background",
                  cursor: "pointer",
                  display: "inline",
                }}
                ml={4}
                onClick={goRegister}
              >
                {t("去注册")}
              </Grid>
            </Grid>
          </Grid>
        </Grid>
        <Grid mt={30} mb={36} container justifyContent={"center"}>
          <Button color={"PRIMARY"} sx={{ width: 226, height: 34 }} onClick={goLoginBinding}>
            {t("登录")}
          </Button>
        </Grid>
      </Grid>
    </OuterShellTitleClose>
  )
}
