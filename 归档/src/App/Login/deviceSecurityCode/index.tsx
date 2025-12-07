import { useKeyPress } from "ahooks"
import React, { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useLocation, useNavigate } from "react-router"

import { Button, LoginContainer } from "~/App/Login/components"
import { DragHeaderBar } from "~/components"
import NewFormInput from "~/components/NewFormInput"
import { showToast } from "~/components/UncappedToast"
import { SvgIcon } from "~/icons"
import { addLoginAndUser, initUserSqlite, securityCodeLogin } from "~/services/java/login"
import { session } from "~/session"
import { updateUser, userModule } from "~/StateManager"
import { Box, Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

/**
 * 校验设备安全码
 */
export const VerifyDeviceSecurityCode: React.FC = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  // 校验参数
  const { scKey, loginType, account, password } = location.state || {}
  // 安全码
  const [securityCode, setSecurityCode] = useState("")
  // const [securityCodeError, setSecurityCodeError] = useState("")
  // 是否允许提交
  const [isAllowSubmit, setIsAllowSubmit] = useState(false)
  // 提交状态
  const [loading, setLoading] = useState(false)

  // 校验内容
  // const handleVerifySubmit = () => {
  //   const isPassSecurityCode = handleVerifySecurityCode({
  //     code: securityCode,
  //     message: t("请输入6位包含字母、数字的安全码"),
  //     verifyRes: isValidSecurityCode(securityCode),
  //     callback: setSecurityCodeError,
  //   })
  //
  //   // 校验通过，允许提交
  //   setIsAllowSubmit(isPassSecurityCode)
  // }

  // 提交表单
  const handleConfirmSubmit = async () => {
    try {
      setLoading(true)

      const loginRes = await securityCodeLogin({ scKey, securityCode })

      if (!loginRes) {
        showToast(t("登录失败~请重新登录"))
        navigate("/login")

        return
      }

      const { token, userUID, nickname, userName, avatar } = loginRes
      session.signIn(token, loginRes)

      await initUserSqlite()
      // 记录用户登录账号
      await addLoginAndUser({
        password,
        loginType,
        loginAccount: account,
      })

      userModule.dispatch(updateUser(userUID, { id: userUID, nickname, username: userName, avatar }))

      navigate("/login/loading")
    } catch (error: any) {
      // 安全码登录已过期
      if (error.code === 40072) {
        navigate("/login")
        showToast(t("停留时间过久~请重新登录"))

        return
      }

      // 安全码登录不在同一台设备上
      if ([40042, 40073].includes(error.code)) {
        navigate("/login")
        showToast(t("登录失败~请重新登录"))

        return
      }

      if (isShowErrorMessage(error)) {
        let message = error.message

        if (message === "UNKNOWN") {
          message = t("请求失败")
        }

        showToast(message)
      }
    } finally {
      setLoading(false)
    }
  }

  // 触发校验
  useEffect(() => {
    // handleVerifySubmit()
    setIsAllowSubmit(Boolean(securityCode))
  }, [securityCode])

  // 绑定按钮监听
  useKeyPress("enter", () => {
    if (isAllowSubmit) {
      handleConfirmSubmit()
    }
  })

  return (
    <LoginContainer>
      {/* 可拖拽顶部 */}
      <DragHeaderBar />
      {/* 内容区域 */}
      <Grid container flexDirection="column" mt={96}>
        <SvgIcon size={88} color="#4791ff" type="icon-device" />
        <Box sx={{ marginTop: 32, fontWeight: 600, fontSize: 20, color: "#333", textAlign: "center" }}>
          {t("在新设备登录需要验证")}
        </Box>
        <Box sx={{ marginTop: 12, fontSize: 14, color: "#666", textAlign: "center" }}>
          {t("为了保障你的账号安全，需输入设备安全码进行验证。")}
        </Box>
        <NewFormInput
          type="password"
          value={securityCode}
          onChange={(val) => setSecurityCode(val)}
          // maxLength={6}
          placeholder={t("请输入安全码")}
          boxStyle={{ marginTop: 24, borderRadius: 30 }}
        />
        {/* 输入安全码校验 */}
        {/* {securityCodeError && ( */}
        {/*   <Box ml={2} mt={2} fontSize={12} color="#ff4d4f"> */}
        {/*     {securityCodeError} */}
        {/*   </Box> */}
        {/* )} */}
        <Button
          disabled={!isAllowSubmit || loading}
          loading={loading}
          onClick={handleConfirmSubmit}
          sx={{ marginTop: 32, color: "#fff" }}
        >
          {t("登录")}
        </Button>
      </Grid>
    </LoginContainer>
  )
}
