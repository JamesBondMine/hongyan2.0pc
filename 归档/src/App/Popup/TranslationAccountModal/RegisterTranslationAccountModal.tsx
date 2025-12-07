import { useState } from "react"
import { useTranslation } from "react-i18next"

import { Button, OuterShellTitleClose } from "~/components"
import NewFormInput from "~/components/NewFormInput"
import { useFlashToast, useIsMobileSize } from "~/hooks"
import { closeTranslationAccountModal as onCancelModal } from "~/hooks/useTranslationAccount"
import { Grid } from "~/system"

import { ButtonLoading } from "./ButtonLoading"
import { labelFontStyle } from "./comment"
import { useFetchAccountInfo } from "./useFetchAccountInfo"

export function RegisterTranslationAccountModal() {
  const { t } = useTranslation()
  const [account, setAccount] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const flashToast = useFlashToast()
  const { isLoading, registerAccountHandler } = useFetchAccountInfo()
  const isMobile = useIsMobileSize()
  // 去注册
  const goRegister = async () => {
    if (!account) {
      flashToast(t("请输入账号"))

      return
    }

    if (!password) {
      flashToast(t("请输入密码"))

      return
    }

    if (!confirmPassword) {
      flashToast(t("请确认密码"))

      return
    }

    if (password !== confirmPassword) {
      flashToast(t("两次密码不一致"))

      return
    }

    registerAccountHandler({ account, password })
  }

  return (
    <OuterShellTitleClose title={t("注册账户")} onCancel={onCancelModal} width={isMobile ? 280 : 450}>
      {isLoading && <ButtonLoading />}
      <Grid mt={18} container flexDirection={"column"} px={isMobile ? 10 : 0}>
        <Grid container justifyContent={"center"}>
          <Grid sx={labelFontStyle} style={{ marginRight: isMobile ? 0 : 20 }}>
            {t("账号")}
          </Grid>
          <Grid width={isMobile ? 190 : 300}>
            <NewFormInput
              placeholder={t("请输入账号")}
              value={account}
              onChange={(val) => setAccount(val)}
              minLength={6}
              maxLength={20}
              autoFocus
            />
          </Grid>
        </Grid>
        <Grid container justifyContent={"center"} mt={10}>
          <Grid sx={labelFontStyle} style={{ marginRight: isMobile ? 0 : 20 }}>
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
          </Grid>
        </Grid>
        <Grid container justifyContent={"center"} mt={10}>
          <Grid sx={labelFontStyle} style={{ marginRight: isMobile ? 0 : 20 }}>
            {t("确认密码")}
          </Grid>
          <Grid width={isMobile ? 190 : 300}>
            <Grid>
              <NewFormInput
                placeholder={t("请确认密码")}
                type="password"
                value={confirmPassword}
                onChange={(val) => setConfirmPassword(val)}
                minLength={6}
                maxLength={20}
              />
            </Grid>
          </Grid>
        </Grid>
        <Grid mt={30} mb={36} container justifyContent={"center"}>
          <Button color={"PRIMARY"} sx={{ width: 226, height: 34 }} onClick={goRegister}>
            {t("注册")}
          </Button>
        </Grid>
      </Grid>
    </OuterShellTitleClose>
  )
}
