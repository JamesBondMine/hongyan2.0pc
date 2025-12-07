import { useMount, useUnmount, useUnmountedRef } from "ahooks"
import { QRCodeSVG } from "qrcode.react"
import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import { Link } from "react-router-dom"

import { Toasts } from "~/App/Login/Toasts"
import { DragHeaderBar } from "~/components"
import { useFlashToast } from "~/hooks"
import { web } from "~/services"
import { LoginByScanStatus } from "~/services/java/auth-sdk/WebService"
import { session } from "~/session"
import { Box } from "~/system"
import { getInitData } from "~/utils"

import { productName } from "../../../../package.json"
import { ReactComponent as RefreshIcon } from "../assets/refresh_icon.svg"
import { ReactComponent as SuccessIcon } from "../assets/success_icon.svg"
import { LoginContainer } from "../components"

export default () => {
  const initData = getInitData() || {}
  const flashToast = useFlashToast()
  const { t } = useTranslation()
  const navigate = useNavigate()

  const timerId = useRef<number>()
  const ewmRef = useRef("")
  const unmountedRef = useUnmountedRef()
  const [qrCode, setQrCode] = useState("")
  const [qrStatus, setQrStatus] = useState<number | null>(null)

  useMount(() => {
    getQrCode()
  })

  useUnmount(() => {
    clearTimer()
  })

  const getQrCode = async () => {
    const { code, ewm } = await web.getLoginQrCode()

    if (code) {
      ewmRef.current = ewm
      setQrCode(code)
      refreshScanResult()
    }
  }

  const clearTimer = () => {
    if (timerId.current) {
      clearTimeout(timerId.current)
      timerId.current = undefined
    }
  }

  const refreshScanResult = async () => {
    clearTimer()

    // 检查组件是否已卸载
    if (unmountedRef.current) return

    const { status, userInfoVo } = (await web.getQrLoginResult(ewmRef.current)) || {}

    setQrStatus(status)

    if (status === LoginByScanStatus.CONFIRM_LOGIN) {
      session.signIn(userInfoVo?.token as string, userInfoVo)
      navigate("/login/loading")

      return
    }

    if (status === LoginByScanStatus.CANCEL_LOGIN) {
      flashToast(t("已取消扫码"))
    } else if (status !== LoginByScanStatus.TIMEOUT) {
      timerId.current = window.setTimeout(() => {
        refreshScanResult()
      }, 1000)
    }
  }

  return (
    <LoginContainer>
      <DragHeaderBar />
      <Box textAlign="center" mt={80} fontWeight={500} fontSize={20} color="#333">
        {t("扫码登录")}
      </Box>
      <Box textAlign="center" mt={10} fontSize={14} color="#999">
        {t("使用")}
        {initData && initData.projectName ? initData.projectName : productName}
        {t("移动端扫描二维码")}
      </Box>
      <Box mt={40} width={170} height={170} margin="40px auto 0" position="relative">
        {qrCode && (
          <QRCodeSVG
            style={{
              width: 170,
              height: 170,
            }}
            value={qrCode}
          />
        )}
        {(qrStatus === LoginByScanStatus.TIMEOUT || qrStatus === LoginByScanStatus.CONFIRM_LOGIN) && (
          <Box
            sx={{
              position: "absolute",
              left: 0,
              top: 0,
              width: "100%",
              height: "100%",
              background: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {qrStatus === LoginByScanStatus.TIMEOUT && (
              <Box textAlign="center" onClick={getQrCode}>
                <RefreshIcon />
                <Box color={"#FFF"} fontSize={12} mt={5}>
                  {t("二维码已过期")}
                </Box>
              </Box>
            )}
            {qrStatus === LoginByScanStatus.CONFIRM_LOGIN && (
              <Box textAlign="center">
                <SuccessIcon />
                <Box color={"#FFF"} fontSize={12} mt={5}>
                  {t("扫描成功")}
                </Box>
              </Box>
            )}
          </Box>
        )}
      </Box>
      <Box textAlign="center" mt={30}>
        <Link to="/login" style={{ color: "#4791FF", fontSize: 12 }}>
          {t("账密登录")}
        </Link>
      </Box>
      <Toasts />
    </LoginContainer>
  )
}
