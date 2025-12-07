import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate, useParams } from "react-router"
import Storage from "store"

import {
  BackButton,
  Button,
  CodeInput,
  FormInput,
  InputBox,
  LoginContainer,
  PasswordInput,
  PhoneInput,
} from "~/App/Login/components"
import { Loading } from "~/App/Login/CorporateNumber/Loading"
import { Toasts } from "~/App/Login/Toasts"
import { DragHeaderBar } from "~/components"
import { OssStorage } from "~/constant"
import { useAreaCode, useFlashToast, useSetAreaCode } from "~/hooks"
import { login } from "~/services"
import { EUsernameType, EVerificationCodeType, NoSenseVerifyCodeType } from "~/services/api"
import { CreateTextVerCodeType } from "~/services/java/auth-sdk/VerificationCodeService"
import { Box } from "~/system"
import weakPasswordManager from "~/utils/checkWeakPassword"
import { isValidEmail, isValidPhone } from "~/utils/common"
import { passwordPattern1, passwordPattern2, passwordTypePattern } from "~/utils/login"
import { isShowErrorMessage } from "~/utils/service"

export default () => {
  const areaCode = useAreaCode()
  const setAreaCode = useSetAreaCode()
  const flashToast = useFlashToast()

  const { t } = useTranslation()
  const routeParams = useParams()
  const navigate = useNavigate()
  const initAppData = Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data : null

  const isPageEmail = routeParams.type === "email"
  const loginType = isPageEmail ? EUsernameType.EMAIL : EUsernameType.PHONE

  const [account, setAccount] = useState("")
  const [code, setCode] = useState("")
  const [pwd, setPwd] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)

  const passwordRules = useMemo(() => {
    return [
      { pattern: passwordPattern1, msg: t("密码长度6-16") },
      { pattern: passwordPattern2, msg: t("密码须包含字母、数字") },
    ]
  }, [])

  const passwordRemindMsg =
    initAppData?.checkEnglishSymbol === "true"
      ? t("密码至少6个字符，同时包含字母、数字、符号")
      : t("密码至少6个字符，不能全是字母或数字")

  const onCheckInput = async () => {
    if (isPageEmail) {
      if (!isValidEmail(account)) {
        flashToast(t("请输入正确的邮箱格式，如：google@mail.com"))

        return false
      }
    } else {
      if (!isValidPhone(account)) {
        flashToast(t("请输入有效手机号"))

        return false
      }
    }

    return true
  }

  const onBeforeXhr = async ({ code, ticket, randstr, captchaVerifyParam }: NoSenseVerifyCodeType) => {
    try {
      const res = await login.accountSendVerificationCode({
        verificationCodeType: EVerificationCodeType.RETRIEVE_PASSWORD,
        loginInfo: account,
        loginType,
        areaCode,
        code,
        ticket,
        randstr,
        captchaVerifyParam,
      })

      if (res) {
        flashToast(t("验证码已发送"))

        return Promise.resolve()
      }

      return Promise.reject()
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      return Promise.reject(error)
    }
  }

  const onSubmit = async () => {
    let patternMessage: string
    const isPass = passwordRules.every((rule) => {
      const bool = rule.pattern.test(password)

      if (!bool) {
        patternMessage = rule.msg
      }

      return bool
    })

    if (!isPass) {
      flashToast(patternMessage!)
    } else if (pwd !== password) {
      flashToast(t("两次密码输入不一致"))
    } else {
      setLoading(true)
      try {
        await login.resetPassword({
          loginInfo: account,
          password,
          loginType,
          type: EVerificationCodeType.RETRIEVE_PASSWORD,
          code,
          areaCode,
        })
        const result = await login.login({
          loginInfo: account,
          password,
          loginType,
          verificationCodeType: EVerificationCodeType.LOGIN,
          areaCode,
        })

        if (loginType === EUsernameType.EMAIL) {
          Storage.set("SIGNUP_EMAIL", account)
        } else {
          Storage.set("SIGNUP_PHONE", account)
        }

        weakPasswordManager.setPassword(password, result.userUID as string)

        navigate("/login/loading")
      } catch (error: any) {
        // 需要安全码登录
        if (error.code === 10009) {
          navigate("/login/securityCode", { state: { scKey: error.message, loginType, account, password } })

          return
        }

        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      } finally {
        setLoading(false)
      }
    }
  }

  return (
    <LoginContainer>
      <DragHeaderBar />
      <BackButton />
      <Box fontSize={20} fontWeight={500} mt={30} mb={24} color="#333">
        {t(isPageEmail ? "使用邮箱设置新密码" : "使用手机号设置新密码")}
      </Box>
      {isPageEmail ? (
        <InputBox style={{ marginBottom: 14 }}>
          <FormInput value={account} onChange={setAccount} placeholder={t("请输入您的邮箱")} maxLength={50} />
        </InputBox>
      ) : (
        <PhoneInput
          areaCode={areaCode}
          value={account}
          style={{ marginBottom: 14 }}
          onChange={setAccount}
          onChangeArea={setAreaCode}
        />
      )}
      <CodeInput
        code={code}
        disabled={account.length < 1}
        style={{ marginBottom: 14 }}
        onChange={setCode}
        onCheckInput={onCheckInput}
        onBeforeXhr={onBeforeXhr}
        verCodeParams={
          isPageEmail
            ? undefined
            : {
                loginName: account,
                type: CreateTextVerCodeType.PhoneForgetPassword,
              }
        }
      />
      <PasswordInput
        value={password}
        style={{ marginBottom: 14 }}
        placeholder={t("请设置新密码")}
        onChange={setPassword}
        inputLimitRule={passwordTypePattern}
        inputResultRules={passwordRules}
      />
      <PasswordInput value={pwd} style={{ marginBottom: 14 }} placeholder={t("请再次输入新密码")} onChange={setPwd} />
      <Box mt={-8} ml={10} sx={{ fontSize: 12, color: "#2E3033" }}>
        {passwordRemindMsg}
      </Box>
      <Button
        disabled={!account || !code || !password || !pwd || loading}
        onClick={onSubmit}
        color="PRIMARY"
        sx={{ marginTop: 16 }}
      >
        {t("登录")}
      </Button>

      <Toasts />
      {loading && <Loading />}
    </LoginContainer>
  )
}
