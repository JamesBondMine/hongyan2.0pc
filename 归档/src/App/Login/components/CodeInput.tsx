import { type CSSProperties, type FC } from "react"
import { useTranslation } from "react-i18next"

import { CountDown } from "~/components"
import { NoSenseVerifyCodeType } from "~/services/api"
import { CreateTextVerCodeType } from "~/services/java/auth-sdk/VerificationCodeService"

import FormInput from "./FormInput"
import { InputBox } from "./style"

interface CodeInputProps {
  code: string
  disabled: boolean
  onChange: (code: string) => void
  onTimeEnd?: () => void
  onCheckInput?: () => Promise<boolean>
  onBeforeXhr: (params: NoSenseVerifyCodeType) => Promise<any>
  maxLength?: number
  placeholder?: string
  style?: CSSProperties
  verCodeParams?: { loginName: string; type: CreateTextVerCodeType }
}

// 点击获取手机/邮箱验证码，verCodeParams有值会打开弹窗获取图形验证码，否则直接获取手机/邮箱验证码并倒计时
const CodeInput: FC<CodeInputProps> = ({
  code,
  maxLength,
  disabled,
  placeholder,
  style,
  onTimeEnd,
  onChange,
  onCheckInput,
  onBeforeXhr,
  verCodeParams,
}) => {
  const { t } = useTranslation()

  return (
    <InputBox sx={{ paddingRight: 0, ...style }}>
      <FormInput
        value={code}
        onChange={onChange}
        placeholder={placeholder || t("请输入验证码")}
        maxLength={maxLength || 20}
      />
      <CountDown
        disabled={disabled}
        style={{ marginLeft: 8 }}
        onCheckInput={onCheckInput}
        onTimeEnd={onTimeEnd}
        onBeforeXhr={onBeforeXhr}
        verCodeParams={verCodeParams}
      />
    </InputBox>
  )
}

export default CodeInput
