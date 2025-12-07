import { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal } from "~/components"
import { useFlashToast } from "~/hooks"
import { verificationCode } from "~/services"
import { Grid, Image, Input } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

export type VerificationCodeModalProps = {
  onCancel(): void
  setCount(count: number): void
}

export const VerificationCodeModal: React.FC<VerificationCodeModalProps> = ({ onCancel, setCount }) => {
  const flashToast = useFlashToast()
  // 验证码图片 url
  const [verificationCodeImgUrl, setVerificationCodeImgUrl] = useState<string>("")
  const { t } = useTranslation()
  // 输入的验证码
  const [verificationCodeValue, setVerificationCodeValue] = useState<string>("")
  const onVerificationValue = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => setVerificationCodeValue(e.currentTarget.value),
    [],
  )

  // 获取验证码
  const getVerificationCode = useCallback(async () => {
    try {
      const imgUrl = await verificationCode.getVerificationCode()

      setVerificationCodeImgUrl(imgUrl)
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }, [flashToast])

  useEffect(() => {
    void getVerificationCode()
  }, [getVerificationCode])

  // 验证验证码
  const checkedVerification = useCallback(async () => {
    if (!verificationCodeValue) {
      return flashToast(t("请输入验证码"))
    }

    try {
      const verificationCodeIsCorrect = await verificationCode.verifyingVerificationCode(verificationCodeValue)

      if (!verificationCodeIsCorrect) {
        return flashToast(t("验证码错误"))
      }

      setCount(0)
      onCancel()
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    }
  }, [verificationCodeValue, flashToast, setCount, onCancel])

  const onCheckedVerification = useCallback(() => {
    void checkedVerification()
  }, [checkedVerification])

  return (
    <ConfirmationModal
      title={t("验证码")}
      width={310}
      confirmText={t("确定")}
      onCancel={onCancel}
      onConfirm={onCheckedVerification}
    >
      <Grid container gap={10} alignItems="flex-start">
        <Grid container px={12} flex={1} py={10} border={1} borderRadius={4} borderColor="#C6C6C8">
          <Input
            onChange={onVerificationValue}
            placeholder={t("请输入验证码")}
            sx={{
              typography: "verificationInput",
              color: "verificationInput.foreground",
              "&::placeholder": {
                color: "verificationInput.foregroundPlaceholder",
              },
            }}
          />
        </Grid>
        <Grid
          container
          flexDirection="column"
          sx={{
            cursor: "pointer",
          }}
          onClick={getVerificationCode}
        >
          <Image src={verificationCodeImgUrl} />
          <Grid fontSize={12} fontWeight={400} color="#999999">
            {t("点击图形换一张")}
          </Grid>
        </Grid>
      </Grid>
    </ConfirmationModal>
  )
}
