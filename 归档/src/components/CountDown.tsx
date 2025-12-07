import { styled } from "@mui/system"
import { useUnmount } from "ahooks"
import { type CSSProperties, type FC, forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { VerCodeModal } from "~/App/Login/components/VerCodeModal"
import { CaptchaVersionEnum } from "~/constant"
import { useAliyunCaptcha } from "~/hooks/useAliyunCaptcha"
import { useTencentCaptcha } from "~/hooks/useTencentCaptcha"
import { NoSenseVerifyCodeType } from "~/services/api"
import { CreateTextVerCodeType } from "~/services/java/auth-sdk/VerificationCodeService"
import { session } from "~/session"

const Button = styled("button")({
  boxSizing: "border-box",
  height: 40,
  backgroundColor: "#4791FF",
  color: "#fff",
  padding: "0 20px",
  outline: "none",
  border: "none",
  appearance: "none",
  textWrap: "nowrap",
  whiteSpace: "nowrap",
  borderRadius: 20,
  fontSize: 12,
  fontWeight: 400,
  cursor: "pointer",
  "&:disabled": {
    opacity: 0.5,
    cursor: "not-allowed",
  },
})

interface CountDownProps {
  disabled: boolean
  onCheckInput?: () => Promise<boolean>
  onBeforeXhr?: (params: NoSenseVerifyCodeType) => Promise<any>
  onTimeEnd?: () => void
  time?: number
  format?: string
  startText?: string
  resetText?: string
  style?: CSSProperties
  verCodeParams?: { loginName: string; type: CreateTextVerCodeType }
}

const CountDown: FC<CountDownProps> = forwardRef((props, ref) => {
  const { t } = useTranslation()
  // 腾讯云验证
  const { captchaTicket, captchaRandStr, captchaErrorCode, showCaptcha, resetCaptchaRes } = useTencentCaptcha()
  // 阿里云验证
  const { aliyunCaptchaCode, aliyunCaptchaErrorCode, triggerAliyunVerify, resetAliyunCaptchaCode } = useAliyunCaptcha()
  // 是否阿里云连续验证失败
  const [isContinueAliyunError, setIsContinueAliyunError] = useState<boolean>(false)

  const {
    disabled = false,
    time,
    format,
    startText,
    resetText,
    style,
    onTimeEnd,
    onCheckInput,
    onBeforeXhr,
    verCodeParams,
  } = {
    time: 60,
    format: "@@s" + t("重新获取"),
    startText: t("获取验证码"),
    resetText: t("重新获取"),
    ...props,
  }

  const counting = useRef(false)
  const timeId = useRef<number | null>(null)
  const second = useRef<number>(time)
  const [message, setMessage] = useState<string>(startText)
  const [open, setOpen] = useState(false)
  const [immediateDisabled, setImmediateDisabled] = useState(false)

  const currentDisabled = disabled || counting.current || immediateDisabled

  useUnmount(() => {
    clearTimer()
  })

  const reset = () => {
    clearTimer()

    setImmediateDisabled(false)
    counting.current = false
    second.current = time
    timeId.current = null
    setMessage(startText)
  }

  const start = () => {
    if (counting.current) {
      return
    }

    counting.current = true
    setMessage(format.replace("@@", `${second.current}`))
    macroTick()
  }

  const macroTick = () => {
    if (!counting.current) {
      return
    }

    clearTimer()
    // @ts-ignore
    timeId.current = setTimeout(() => {
      if (second.current > 1) {
        second.current = second.current - 1
        setMessage(format.replace("@@", `${second.current}`))
        macroTick()
      } else {
        timeId.current = null
        second.current = time
        counting.current = false
        setMessage(resetText)
        onTimeEnd?.()
      }
    }, 1000)
  }

  const clearTimer = () => {
    timeId.current && clearTimeout(timeId.current as number)
  }

  const onClickBtn = async () => {
    if (currentDisabled) return

    // 邮箱注册时，不需要验证
    if (!verCodeParams || session.captchaVersion === CaptchaVersionEnum.NONE) {
      handleSendCode()

      return
    }

    // 后台开启图文验证码时，非邮箱注册时，打开弹框
    if (session.captchaVersion === CaptchaVersionEnum.PHOTO) {
      setOpen(true)
    } else {
      setOpen(false)

      switch (session.captchaVersion) {
        case CaptchaVersionEnum.TENCENT:
          showCaptcha()
          break
        case CaptchaVersionEnum.ALIYUN:
          // 重置阿里云验证失败状态
          setIsContinueAliyunError(false)
          triggerAliyunVerify()
          break
      }
    }
  }

  // 发送验证码
  const handleSendCode = async (code?: string) => {
    // 校验input输入的内容是否符合规则
    if (onCheckInput) {
      const checkBool = await onCheckInput()

      if (!checkBool) return
    }

    if (onBeforeXhr) {
      try {
        setImmediateDisabled(true)
        await onBeforeXhr({
          code,
          ticket: captchaTicket,
          randstr: captchaRandStr,
          captchaVerifyParam: aliyunCaptchaCode,
        })
        start()

        return true
      } catch (error: any) {
        // 验证码错误，重新输入
        if (error.code === 450010) return false

        // 阿里无感验证错误处理
        if (session.captchaVersion === CaptchaVersionEnum.ALIYUN) {
          // 阿里云无感二次验证
          if (error.code === 51002) {
            if (isContinueAliyunError) {
              setOpen(true)
            } else {
              setIsContinueAliyunError(true)
              triggerAliyunVerify(false)
            }
          }

          // 阿里云验证超时，降级使用图文验证码
          if (error.code === 51006) {
            setOpen(true)
          }
        }

        return true
      } finally {
        setImmediateDisabled(false)
        // 重置腾讯云验证码返回值
        resetCaptchaRes()
        // 重置阿里云验证码返回值
        resetAliyunCaptchaCode()
      }
    }
  }

  // 监听腾讯验证码状态
  useEffect(() => {
    // 未完成验证时，不处理
    if (!captchaTicket) return

    // 验证失败时，降级使用图文验证码
    if (captchaErrorCode) {
      setOpen(true)

      return
    }

    // 验证成功，触发登录
    handleSendCode()
  }, [captchaTicket])

  // 监听阿里云验证码状态
  useEffect(() => {
    // 未完成验证时，不处理
    if (!aliyunCaptchaCode) return

    // 验证失败时，降级使用图文验证码
    if (aliyunCaptchaErrorCode) {
      setOpen(true)

      return
    }

    // 验证成功，触发登录
    handleSendCode()
  }, [aliyunCaptchaCode, aliyunCaptchaErrorCode])

  useImperativeHandle(ref, () => ({
    reset,
    start,
  }))

  return (
    <>
      <Button disabled={currentDisabled} onClick={onClickBtn} sx={style}>
        {message}
      </Button>
      {open && !!verCodeParams && <VerCodeModal {...verCodeParams} setOpen={setOpen} callBack={handleSendCode} />}
    </>
  )
})

export default CountDown
