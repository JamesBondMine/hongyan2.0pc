import { useTranslation } from "react-i18next"

import { DragHeaderBar } from "~/components"
import { Box } from "~/system"

import { ReactComponent as EmailSignupIcon } from "../assets/icon-email-signup.svg"
import { ReactComponent as PhoneSignupIcon } from "../assets/icon-phone-signup.svg"
import { BackButton, RegisterLink, LoginContainer } from "../components"

const Register = () => {
  const { t } = useTranslation()

  return (
    <LoginContainer>
      <DragHeaderBar />
      <BackButton />
      <Box fontSize={20} fontWeight={500} mt={30} mb={24} color="#333">
        {t("选择找回密码方式")}
      </Box>
      <RegisterLink
        to="/login/forget/phone"
        iconNode={<PhoneSignupIcon />}
        title={t("手机号找回")}
        subTitle={t("通过手机号找回密码")}
      />
      <RegisterLink
        to="/login/forget/email"
        iconNode={<EmailSignupIcon />}
        title={t("邮箱找回")}
        subTitle={t("通过邮箱找回密码")}
      />
    </LoginContainer>
  )
}

export default Register
