import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate, useParams } from "react-router"
import { Link, useSearchParams } from "react-router-dom"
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
import { OssStorage, SystemConfigEnum } from "~/constant"
import { useAreaCode, useFlashToast, useSetAreaCode } from "~/hooks"
import { login } from "~/services"
import { EUsernameType, EVerificationCodeType, NoSenseVerifyCodeType } from "~/services/api"
import { CreateTextVerCodeType } from "~/services/java/auth-sdk/VerificationCodeService"
import { Box } from "~/system"
import { isValidEmail, isValidPhone } from "~/utils/common"
import { passwordPattern1, passwordPattern2, passwordTypePattern } from "~/utils/login"
import { isShowErrorMessage } from "~/utils/service"

export default () => {
  const areaCode = useAreaCode()
  const setAreaCode = useSetAreaCode()
  const flashToast = useFlashToast()

  const { t } = useTranslation()
  const routeParams: any = useParams()
  const navigate = useNavigate()

  const isPageEmail = +routeParams.type === EUsernameType.EMAIL || routeParams.type === "email"
  const isPageAccount = +routeParams.type === EUsernameType.ACCOUNT || routeParams.type === "account"
  const loginType = isPageEmail ? EUsernameType.EMAIL : isPageAccount ? EUsernameType.ACCOUNT : EUsernameType.PHONE
  const initAppData = Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data : null
  const isIndependent = Storage.get(SystemConfigEnum.ENV_TYPE) === "independent"

  const [searchParams] = useSearchParams()
  const [account, setAccount] = useState(searchParams?.get("account") || "")
  const [code, setCode] = useState("")
  const [pwd, setPwd] = useState("")
  const [inviteCode, setInviteCode] = useState("")
  const [password, setPassword] = useState("")
  const [checked, setChecked] = useState(true)
  const [loading, setLoading] = useState(false)

  const [isSendingCode, setIsSendingCode] = useState(false)

  const passwordRules = useMemo(() => {
    return [
      { pattern: passwordPattern1, msg: t("密码长度6-16") },
      { pattern: passwordPattern2, msg: t("密码须包含字母、数字") },
    ]
  }, [])

  const [accountError, setAccountError] = useState("")

  const validateAccount = (value: string) => {
    // 允许账号纯数字
    const accountNumber = isIndependent && initAppData.numberAccount === "true"

    if (!accountNumber && value.length < 2) {
      setAccountError(t("帐号前两位必须为英文，只支持英文或数字"))
    } else if (!accountNumber && !/^[a-zA-Z]{2}/.test(value)) {
      setAccountError(t("帐号前两位必须为英文，只支持英文或数字"))
    } else if (value.length < 6 || value.length > 16) {
      setAccountError(t("帐号长度6～16位"))
    } else {
      setAccountError("")
    }
  }

  const passwordRemindMsg =
    initAppData?.checkEnglishSymbol === "true"
      ? t("密码至少6个字符，同时包含字母、数字、符号")
      : t("密码至少6个字符，不能全是字母或数字")

  // 注册是 若为大陆手机号, 是否需要验证码, hidden
  const hiddenCodeInput =
    !isPageEmail && !isPageAccount && isIndependent && initAppData?.cnSmsSendCode === "true" && areaCode === "+86"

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

  const onTimeEnd = () => {
    setIsSendingCode(false)
  }

  // 点击 获取验证码 按钮
  const onBeforeXhr = async ({ code, ticket, randstr, captchaVerifyParam }: NoSenseVerifyCodeType) => {
    try {
      const res = await login.accountSendVerificationCode({
        verificationCodeType: EVerificationCodeType.REGISTRATION,
        loginInfo: account,
        loginType,
        areaCode,
        code,
        ticket,
        randstr,
        captchaVerifyParam,
      })

      setIsSendingCode(true)

      if (res) {
        flashToast(t("验证码已发送"))

        return Promise.resolve()
      }

      return Promise.reject()
    } catch (error: any) {
      setIsSendingCode(false)

      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      return Promise.reject(error)
    }
  }

  const onSubmit = async () => {
    if (isPageAccount && accountError) {
      flashToast(accountError)

      return
    }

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
        await login.register({
          loginInfo: account,
          loginType,
          code: !isPageAccount && !hiddenCodeInput ? code : undefined,
          areaCode: !isPageAccount ? areaCode : undefined,
          inviteCode,
          password,
        })
        navigate("/login/loading")
      } catch (error: any) {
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
      <Box fontSize={20} fontWeight={500} my={16} lineHeight="28px" color="#333">
        {t(isPageEmail ? "使用邮箱注册" : isPageAccount ? "账号注册" : "使用手机号注册")}
      </Box>
      {isPageEmail ? (
        <InputBox style={{ marginBottom: 14 }}>
          <FormInput
            disabled={isSendingCode}
            value={account}
            onChange={setAccount}
            placeholder={t("请输入您的邮箱")}
            maxLength={50}
          />
        </InputBox>
      ) : isPageAccount ? (
        <Box>
          <InputBox style={{ marginBottom: accountError ? "5px" : "14px" }}>
            <FormInput
              value={account}
              onChange={(newValue: string) => {
                const trimmedValue = newValue.trim()
                setAccount(trimmedValue)
                validateAccount(trimmedValue)
              }}
              placeholder={t("输入账号，英文或数字")}
              maxLength={16}
            />
          </InputBox>
          <>
            {accountError && (
              <Box color="red" sx={{ paddingLeft: "10px", marginBottom: "3px" }} fontSize={12} mt={1}>
                {accountError}
              </Box>
            )}
          </>
        </Box>
      ) : (
        <PhoneInput
          isSendingCode={isSendingCode}
          areaCode={areaCode}
          value={account}
          style={{ marginBottom: 14 }}
          onChange={setAccount}
          onChangeArea={setAreaCode}
        />
      )}
      {!isPageAccount && !hiddenCodeInput && (
        <CodeInput
          code={code}
          disabled={account.length < 1}
          style={{ marginBottom: 14 }}
          onChange={setCode}
          onTimeEnd={onTimeEnd}
          onCheckInput={onCheckInput}
          onBeforeXhr={onBeforeXhr}
          verCodeParams={
            isPageEmail
              ? undefined
              : {
                  loginName: account,
                  type: CreateTextVerCodeType.PhoneRegister,
                }
          }
        />
      )}

      <PasswordInput
        value={password}
        style={{ marginBottom: 14 }}
        placeholder={t("设置密码")}
        onChange={setPassword}
        inputLimitRule={passwordTypePattern}
        inputResultRules={passwordRules}
      />
      <PasswordInput value={pwd} style={{ marginBottom: 14 }} placeholder={t("确认密码")} onChange={setPwd} />
      {initAppData?.isMustInviteCode === "1" && (
        <InputBox>
          <FormInput value={inviteCode} onChange={setInviteCode} placeholder={t("请输入邀请码")} maxLength={6} />
        </InputBox>
      )}
      <Box ml={10} mt={10} sx={{ fontSize: 12, color: "#2E3033" }}>
        {passwordRemindMsg}
      </Box>
      {/*<PrivacyAgreement checked={checked} onClick={() => setChecked(!checked)} />*/}
      <Button
        disabled={
          !account ||
          (!code && !isPageAccount && !hiddenCodeInput) ||
          !password ||
          !pwd ||
          !checked ||
          (initAppData?.isMustInviteCode === "1" && !inviteCode) ||
          loading
        }
        onClick={onSubmit}
        color="PRIMARY"
        sx={{ marginTop: 10 }}
      >
        {t("注册并登录")}
      </Button>
      <Box textAlign="center" fontSize={12} color="#999" mt={14}>
        {t("已有账号?")}{" "}
        <Link to="/login" style={{ color: "#4791FF" }}>
          {t("去登录")}
        </Link>
      </Box>
      <Toasts />
      {loading && <Loading />}
    </LoginContainer>
  )
}
