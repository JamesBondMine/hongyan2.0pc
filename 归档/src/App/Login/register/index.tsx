import { useTranslation } from "react-i18next"

import { DragHeaderBar } from "~/components"
import { Box } from "~/system"

import { ReactComponent as AccountSignupIcon } from "../assets/icon-account-signup.svg"
import { ReactComponent as EmailSignupIcon } from "../assets/icon-email-signup.svg"
import { ReactComponent as PhoneSignupIcon } from "../assets/icon-phone-signup.svg"
import { BackButton, RegisterLink, LoginContainer } from "../components"
import { getSingUpMethods } from "../LoginMethod/hooks/useGetSingUpMethods"

const Register = () => {
  const { t } = useTranslation()
  const registerTypes = getSingUpMethods()

  return (
    <LoginContainer>
      <DragHeaderBar />
      <BackButton />
      <Box fontSize={20} fontWeight={500} mt={30} mb={24} color="#333">
        {t("选择注册方式")}
      </Box>
      {registerTypes.includes("phone") && (
        <RegisterLink
          to="/login/register/phone"
          iconNode={<PhoneSignupIcon />}
          title={t("手机号注册")}
          subTitle={t("通过手机号和验证码注册")}
        />
      )}
      {registerTypes.includes("email") && (
        <RegisterLink
          to="/login/register/email"
          iconNode={<EmailSignupIcon />}
          title={t("邮箱注册")}
          subTitle={t("通过邮箱和验证码注册")}
        />
      )}
      {registerTypes.includes("account") && (
        <RegisterLink
          to="/login/register/account"
          iconNode={<AccountSignupIcon />}
          title={t("账号注册")}
          subTitle={t("通过账号注册")}
        />
      )}
    </LoginContainer>
  )
}

export default Register
