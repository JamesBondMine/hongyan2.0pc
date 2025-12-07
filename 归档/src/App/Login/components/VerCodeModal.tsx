import { Dispatch, SetStateAction, useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal } from "~/components"
import { useFlashToast } from "~/hooks"
import { CreateTextVerCodeType } from "~/services/java/auth-sdk/VerificationCodeService"
import { getCreateTextVerCode } from "~/services/java/verificationCode"
import { Grid, Input } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

import { CaptchaGenerator } from "./VerCodeInput"

export const VerCodeModal = (props: {
  loginName: string
  type: CreateTextVerCodeType
  setOpen: Dispatch<SetStateAction<boolean>>
  callBack: (code: string) => Promise<boolean | undefined>
}) => {
  const { loginName, type, setOpen, callBack } = props
  const flashToast = useFlashToast()
  const { t } = useTranslation()
  const [verCode, setVerCode] = useState("")
  const [inputVerCode, setInputVerCode] = useState("")
  const [disabled, setDisabled] = useState(false)

  // 获取验证码
  const getVerCode = useCallback(async () => {
    try {
      const code = await getCreateTextVerCode(loginName, type)
      setVerCode(code)
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }, [loginName, type])

  const onCancel = () => {
    setOpen(false)
  }

  const onConfirm = async () => {
    if (!inputVerCode) return

    try {
      setDisabled(true)
      const bool = await callBack(inputVerCode)

      if (bool) {
        setOpen(false)

        return
      }

      await getVerCode()
    } catch (error) {
      console.log(error)
    } finally {
      setDisabled(false)
    }
  }

  useEffect(() => {
    getVerCode()
  }, [getVerCode])

  return (
    <ConfirmationModal
      title={t("验证码")}
      width={310}
      confirmText={t("确定")}
      onCancel={onCancel}
      onConfirm={onConfirm}
      okBtnDisabled={disabled}
    >
      <Grid container gap={10} alignItems="flex-start">
        <Grid container px={12} flex={1} py={10} border={1} borderRadius={4} borderColor="#C6C6C8">
          <Input
            value={inputVerCode}
            autoFocus
            onChange={(e) => {
              setInputVerCode(e.currentTarget.value)
            }}
            placeholder={t("请输入验证码")}
            sx={{
              minWidth: 0,
              typography: "verificationInput",
              color: "verificationInput.foreground",
              "& input": {
                width: "100%",
              },
              "&::placeholder": {
                color: "verificationInput.foregroundPlaceholder",
              },
            }}
          />
        </Grid>
        <Grid container flexDirection="column" sx={{ cursor: "pointer" }} onClick={getVerCode}>
          <CaptchaGenerator code={verCode} />
          <Grid fontSize={12} fontWeight={400} color="#999999" sx={{ width: 110 }}>
            {t("换一张")}
          </Grid>
        </Grid>
      </Grid>
    </ConfirmationModal>
  )
}
