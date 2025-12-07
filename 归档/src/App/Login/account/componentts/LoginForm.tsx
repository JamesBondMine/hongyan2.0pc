import { type FC } from "react"
import { useTranslation } from "react-i18next"

import { useAreaCode, useFlashToast, useSetAreaCode } from "~/hooks"
import { login } from "~/services"
import { EUsernameType, NoSenseVerifyCodeType } from "~/services/api/account"
import { CreateTextVerCodeType } from "~/services/java/auth-sdk/VerificationCodeService"
import { isShowErrorMessage } from "~/utils/service"

import { CodeInput, PasswordInput, PhoneInput } from "../../components"

import UserNameInput, { type LoginUserConfig } from "./UserNameInput"

interface LoginFormProps {
  type: EUsernameType.ACCOUNT | EUsernameType.EMAIL | EUsernameType.PHONE
  phoneType: "code" | "password"
  account: string
  password: string
  onChangeAccount: (account: string) => void
  onChangePassword: (password: string) => void
}

const LoginForm: FC<LoginFormProps> = ({ type, phoneType, account, password, onChangeAccount, onChangePassword }) => {
  const areaCode = useAreaCode()
  const setAreaCode = useSetAreaCode()
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  const onBeforeXhr = async ({ code, ticket, randstr, captchaVerifyParam }: NoSenseVerifyCodeType) => {
    try {
      const res = await login.accountSendVerificationCode({
        verificationCodeType: 2,
        loginInfo: account,
        loginType: type,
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

  const onSelectUser = (item: LoginUserConfig) => {
    // 手动选择入库账号，自动填充密码
    onChangePassword(item.password)
  }

  const onClearPassword = () => {
    onChangePassword("")
  }

  if (type === EUsernameType.PHONE) {
    return (
      <>
        <PhoneInput
          value={account}
          areaCode={areaCode}
          onChange={onChangeAccount}
          onClear={onClearPassword}
          onChangeArea={setAreaCode}
          style={{ marginBottom: 14 }}
        />
        {phoneType === "code" ? (
          <CodeInput
            code={password}
            disabled={account.length < 1}
            onChange={onChangePassword}
            onBeforeXhr={onBeforeXhr}
            verCodeParams={{ loginName: account, type: CreateTextVerCodeType.PhoneLoginVerCode }}
          />
        ) : (
          <PasswordInput value={password} onChange={onChangePassword} placeholder={t("请输入密码")} />
        )}
      </>
    )
  }

  if (type === EUsernameType.EMAIL || type === EUsernameType.ACCOUNT) {
    return (
      <>
        <UserNameInput
          value={account}
          placeholder={t(type === EUsernameType.EMAIL ? "请输入邮箱" : "请输入账号")}
          style={{ marginBottom: 14 }}
          showSelectUser={type === EUsernameType.ACCOUNT}
          maxLength={type === EUsernameType.ACCOUNT ? 20 : 100}
          onChange={onChangeAccount}
          onSelectUser={onSelectUser}
          onClear={onClearPassword}
        />
        {phoneType === "code" ? (
          <CodeInput
            code={password}
            disabled={account.length < 1}
            onChange={onChangePassword}
            onBeforeXhr={onBeforeXhr}
          />
        ) : (
          <PasswordInput value={password} onChange={onChangePassword} placeholder={t("请输入密码")} />
        )}
      </>
    )
  }

  return <></>
}

export default LoginForm
