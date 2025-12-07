import { useToggle } from "ahooks"
import { useCallback, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import Storage from "store"

import { ConfirmationModal } from "~/App/Settings/components"
import NewFormInput from "~/components/NewFormInput"
import { OssStorage } from "~/constant"
import { useFlashToast, useIsMobileSize } from "~/hooks"
import { auth } from "~/services"
import { session } from "~/session"
import { operateUpdatePasswordModal } from "~/StateManager/Popup/processor"
import { Box, Grid } from "~/system"
import { passwordPattern1, passwordPattern2, passwordTypePattern, resizeElectronMinWindow } from "~/utils"
import weakPasswordManager from "~/utils/checkWeakPassword"
import { isShowErrorMessage } from "~/utils/service"
import { useWebSocket } from "~/websocket"

const INIT_FIELDS = { password: "", newPassword: "", confirmPassword: "" }

/**
 * 修改密码确认弹框节点
 */
export const ChangePasswordModal = () => {
  const { t } = useTranslation()
  const { close } = useWebSocket()
  const isMobile = useIsMobileSize()
  const navigate = useNavigate()
  const flashToast = useFlashToast()
  const initAppData = Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).data : null
  const [showChangePasswordModal, { setLeft: closeChangePasswordModal, setRight: openChangePasswordModal }] =
    useToggle(false)
  const [matchMsg, setMatchMsg] = useState<{ isPass: boolean; msg?: string }>({ isPass: true })
  const [fields, setFields] = useState(INIT_FIELDS)

  const passwordRules = useMemo(() => {
    return [
      { pattern: passwordPattern1, msg: t("密码长度6-16") },
      { pattern: passwordPattern2, msg: t("密码须包含字母、数字") },
    ]
  }, [])

  // 强制修改密码
  const isForcePassword = useMemo(() => {
    return weakPasswordManager.getISForceUpdate()
  }, [])

  const passwordRemindMsg =
    initAppData?.checkEnglishSymbol === "true"
      ? t("密码至少6个字符，同时包含字母、数字、符号")
      : t("密码至少6个字符，不能全是字母或数字")

  const handlePasswordChange = useCallback(
    (name: keyof typeof fields) => (val: string) => {
      setFields({
        ...fields,
        [name]: val,
      })
    },
    [fields],
  )

  const handleClickCancel = () => {
    operateUpdatePasswordModal(false)
    closeChangePasswordModal()
    setMatchMsg({ isPass: true })
    setFields(INIT_FIELDS)
  }

  const handleConfirm = useCallback(async () => {
    try {
      if (await auth.checkPassword(fields.password)) {
        openChangePasswordModal()
      } else {
        flashToast(t("密码错误，请重新输入"))
      }
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      return
    }
  }, [fields, flashToast, t, openChangePasswordModal])

  const handleConfirmPassword = async () => {
    let patternMessage: string

    const isPass = passwordRules.every((rule) => {
      const bool = rule.pattern.test(fields.newPassword)

      if (!bool) {
        patternMessage = rule.msg
      }

      return bool
    })

    if (!isPass) {
      flashToast(patternMessage!)

      return
    }

    if (fields.newPassword !== fields.confirmPassword) {
      flashToast(t("两次密码输入不一致"))

      return
    }

    try {
      await auth.updatePassword(fields.newPassword)
      flashToast(t("修改成功"))
      handleClickCancel()
      close()
      session.signOut()
      resizeElectronMinWindow()
      navigate("/login")
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      return
    }
  }

  return (
    <ConfirmationModal
      width={isMobile ? 280 : 320}
      onCancel={isForcePassword ? undefined : handleClickCancel}
      leftButtonProps={{ style: { minWidth: "116px" } }}
      rightButtonProps={{ style: { minWidth: "116px" } }}
      onConfirm={!showChangePasswordModal ? handleConfirm : handleConfirmPassword}
      title={t("输入密码")}
    >
      <Grid>
        {!showChangePasswordModal && (
          <NewFormInput
            type="password"
            placeholder={t("请输入原密码")}
            minLength={6}
            maxLength={20}
            value={fields.password}
            onChange={handlePasswordChange("password")}
          />
        )}
        {showChangePasswordModal && (
          <Grid container flexDirection="column" gap={12}>
            <Box>
              <NewFormInput
                type="password"
                placeholder={t("请输入新密码")}
                minLength={6}
                maxLength={20}
                value={fields.newPassword}
                onChange={(val) => {
                  if (passwordTypePattern.test(val)) {
                    handlePasswordChange("newPassword")(val)
                  }

                  const isMatch = passwordRules.every((rule) => {
                    const bool = rule.pattern.test(val)

                    if (!bool) {
                      setMatchMsg({ isPass: false, msg: rule.msg })
                    }

                    return bool
                  })

                  if (!isMatch) return

                  setMatchMsg({ isPass: true })
                }}
              />
              {matchMsg.isPass ? null : (
                <Box ml={2} fontSize={12} color="#ff4d4f">
                  {matchMsg.msg}
                </Box>
              )}
            </Box>
            <NewFormInput
              type="password"
              placeholder={t("请确认密码")}
              minLength={6}
              maxLength={20}
              value={fields.confirmPassword}
              onChange={handlePasswordChange("confirmPassword")}
            />

            <Box mt={-4} ml={4} sx={{ fontSize: 12, color: "#2E3033" }}>
              {passwordRemindMsg}
            </Box>
          </Grid>
        )}
      </Grid>
    </ConfirmationModal>
  )
}
