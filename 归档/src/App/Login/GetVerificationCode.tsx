import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { useCountDown, useFlashToast } from "~/hooks"
import { EUsernameType, EVerificationCodeType } from "~/services/api"

import { Button } from "./Button"
import { useSendVerificationCode } from "./LoginMethod/hooks"

export type GetVerificationCodeProps = {
  account: string
  loginType: EUsernameType
  type: EVerificationCodeType
  areaCode?: string
}

export const GetVerificationCode: React.FC<GetVerificationCodeProps> = ({ account, loginType, type, areaCode }) => {
  const [seconds, isStarted, reset] = useCountDown(60)
  const [disabled, setDisabled] = useState(false)
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const sendVerificationCode = useSendVerificationCode()
  const onGetVerifivationCode = async () => {
    const params = {
      account,
      loginType,
      verificationCodeType: type,
      areaCode,
    }

    if (areaCode && !account) {
      flashToast(t("请输入手机号"))

      return
    } else if (!account) {
      flashToast(t("请输入您的邮箱"))

      return
    }

    setDisabled(true)

    // 奇葩的写法 ！！！
    if (!(await sendVerificationCode(params))) return setDisabled(false)

    reset()
  }

  useEffect(() => {
    setDisabled(false)
  }, [isStarted])

  return (
    <>
      <Button
        disabled={disabled}
        sx={{
          minWidth: 134,
          bgcolor: isStarted ? "#E1E3E8" : "primary.main",
          cursor: isStarted ? "not-allowed" : "pointer",
        }}
        onClick={onGetVerifivationCode}
      >
        {isStarted ? `${t("重新获取")}(${seconds})` : t("获取验证码")}
      </Button>
    </>
  )
}
